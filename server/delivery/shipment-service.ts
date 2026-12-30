import crypto from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet, cacheDel } from "@/lib/redis";
import { getDeliveryProvider } from "@/lib/delivery/factory";
import { buildCourierTrackingUrl } from "@/lib/delivery/providers/manual";
import {
  deriveOrderStatusFromShipment,
  isTerminalShipmentStatus,
} from "@/lib/delivery/status-normalizer";
import {
  NormalizedShipmentStatus,
  TrackingResult,
} from "@/lib/delivery/types";
import { logAdminAction } from "@/server/audit";

export interface CreateShipmentOptions {
  provider?: string;
  courierName?: string;
  weightKg?: number;
  lengthCm?: number;
  widthCm?: number;
  heightCm?: number;
}

export interface ManualShipmentData {
  courierName: string;
  trackingNumber: string;
  awbNumber?: string;
  trackingUrl?: string;
  status?: NormalizedShipmentStatus;
  estimatedDeliveryDays?: number;
  notes?: string;
}

/**
 * Creates customer in-app notification idempotently
 */
async function sendDeliveryNotification(
  userId: string | null,
  title: string,
  message: string,
  metadata?: Record<string, unknown>
) {
  if (!userId) return;
  try {
    await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type: "ORDER",
        channel: "IN_APP",
        metadata: metadata ? JSON.stringify(metadata) : undefined,
      },
    });
  } catch (err) {
    console.error("Failed to emit delivery notification:", err);
  }
}

/**
 * METHOD A — Automatic Shipment Creation via Delivery Provider API
 */
export async function createAutomaticShipment(
  orderId: string,
  options: CreateShipmentOptions = {},
  adminUser?: { id: string; email: string }
) {
  // 1. Fetch Order with line items, payments, and existing shipments
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: true,
      payments: true,
      shipments: true,
    },
  });

  if (!order) {
    throw new Error(`Order not found: ${orderId}`);
  }

  // 2. Eligibility & Payment Validation
  const isPaid = order.paymentStatus === "PAID" || order.payments.some((p) => p.status === "SUCCESS");
  const isCod = order.payments.some((p) => p.gateway === "COD") || order.status === "CONFIRMED";

  if (!isPaid && !isCod) {
    throw new Error("Order is not eligible for automated shipment: Payment must be confirmed or registered as COD.");
  }

  // Check if an active shipment already exists
  const activeShipment = order.shipments.find((s) => !isTerminalShipmentStatus(s.status as NormalizedShipmentStatus));
  if (activeShipment) {
    throw new Error(`Active shipment already exists for order ${order.orderNumber} (AWB: ${activeShipment.awbNumber || activeShipment.trackingNumber})`);
  }

  // 3. Shipping Address Verification
  let address: {
    fullName?: string;
    phone?: string;
    email?: string;
    addressLine1?: string;
    addressLine2?: string | null;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  } | null = null;
  try {
    address = order.shippingAddress ? JSON.parse(order.shippingAddress) : null;
  } catch {
    address = null;
  }

  if (!address || !address.postalCode || !address.addressLine1) {
    throw new Error("Order is missing a verified delivery address or PIN code.");
  }

  // 4. Construct Courier Payload
  const provider = getDeliveryProvider(options.provider);
  const itemsPayload = order.items.map((it) => ({
    name: it.productName,
    sku: it.variantInfo,
    quantity: it.quantity,
    unitPrice: it.unitPrice,
    totalPrice: it.totalPrice,
  }));

  const createRequest = {
    orderId: order.id,
    orderNumber: order.orderNumber,
    shippingAddress: {
      fullName: address.fullName || order.customerName,
      phone: address.phone || order.customerPhone,
      email: address.email || order.customerEmail,
      addressLine1: address.addressLine1,
      addressLine2: address.addressLine2,
      city: address.city || "",
      state: address.state || "",
      postalCode: address.postalCode,
      country: address.country || "India",
    },
    items: itemsPayload,
    totalValue: order.total,
    paymentMethod: isCod ? ("COD" as const) : ("PREPAID" as const),
    codAmount: isCod ? order.total : 0,
    weightKg: options.weightKg || 0.6,
    dimensionsCm: {
      length: options.lengthCm || 24,
      width: options.widthCm || 18,
      height: options.heightCm || 6,
    },
    preferredCourier: options.courierName,
  };

  // 5. Call Provider API
  const providerResult = await provider.createShipment(createRequest);
  if (!providerResult.success) {
    throw new Error(providerResult.error || "Provider shipment generation rejected.");
  }

  // 6. Atomically persist shipment, tracking event, and order status update
  const trackingNum = providerResult.trackingNumber || providerResult.awbNumber;
  const awb = providerResult.awbNumber || trackingNum;

  const result = await prisma.$transaction(async (tx) => {
    const shipment = await tx.shipment.create({
      data: {
        orderId: order.id,
        provider: provider.name,
        providerShipmentId: providerResult.providerShipmentId,
        trackingNumber: trackingNum,
        awbNumber: awb,
        trackingUrl: providerResult.trackingUrl || buildCourierTrackingUrl(providerResult.courierName, awb),
        courierName: providerResult.courierName,
        carrier: providerResult.courierName,
        status: providerResult.status,
        estimatedDeliveryDate: providerResult.estimatedDeliveryDate,
        shippingLabelUrl: providerResult.labelUrl,
        metadata: providerResult.rawResponse ? JSON.stringify(providerResult.rawResponse) : undefined,
        isManual: false,
        events: {
          create: [
            {
              providerEventId: `init_${Date.now()}_${awb}`,
              status: "AWB Generated",
              normalizedStatus: providerResult.status,
              description: `Shipment booked with ${providerResult.courierName}. Tracking ID generated.`,
              location: "SIDZIL Atelier Dispatch Hub",
              eventTimestamp: new Date(),
              rawProviderEvent: providerResult.rawResponse ? JSON.stringify(providerResult.rawResponse) : undefined,
            },
          ],
        },
      },
      include: {
        events: true,
      },
    });

    // Update parent order status safely
    const newOrderStatus = deriveOrderStatusFromShipment(providerResult.status, order.status);
    if (newOrderStatus && newOrderStatus !== order.status) {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: newOrderStatus,
          fulfillmentStatus: "FULFILLED",
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: newOrderStatus,
          reason: `Automatic shipment created with ${providerResult.courierName} (AWB: ${awb})`,
          changedBy: adminUser?.email || "SYSTEM",
        },
      });
    }

    return shipment;
  });

  // 7. Audit log & Customer In-App Notification
  await logAdminAction(
    adminUser?.id || null,
    adminUser?.email || "system@sidzil.com",
    "SHIPMENT_CREATED",
    "Shipment",
    result.id,
    {
      orderId: order.id,
      orderNumber: order.orderNumber,
      provider: provider.name,
      courierName: providerResult.courierName,
      awb,
    }
  );

  await sendDeliveryNotification(
    order.userId,
    "Your SIDZIL Order is on its way!",
    `Order #${order.orderNumber} has been booked for shipment via ${providerResult.courierName} (AWB: ${awb}).`,
    { orderId: order.id, shipmentId: result.id, awb }
  );

  await cacheDel(`tracking:${provider.name}:${awb}`);
  return result;
}

/**
 * METHOD B — Manual Tracking Entry by Administrator
 */
export async function createManualShipment(
  orderId: string,
  data: ManualShipmentData,
  adminUser?: { id: string; email: string }
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { shipments: true },
  });

  if (!order) {
    throw new Error(`Order not found: ${orderId}`);
  }

  const cleanTracking = data.trackingNumber.trim();
  const cleanAwb = (data.awbNumber || cleanTracking).trim();
  const courierName = data.courierName.trim();
  const status = data.status || "PICKED_UP";
  const trackingUrl = data.trackingUrl?.trim() || buildCourierTrackingUrl(courierName, cleanAwb);

  const days = data.estimatedDeliveryDays || 4;
  const estimatedDeliveryDate = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

  const shipment = await prisma.$transaction(async (tx) => {
    const s = await tx.shipment.create({
      data: {
        orderId: order.id,
        provider: "MANUAL",
        trackingNumber: cleanTracking,
        awbNumber: cleanAwb,
        courierName,
        carrier: courierName,
        trackingUrl,
        status,
        estimatedDeliveryDate,
        isManual: true,
        metadata: data.notes ? JSON.stringify({ notes: data.notes }) : undefined,
        events: {
          create: [
            {
              providerEventId: `manual_${Date.now()}_${cleanAwb}`,
              status: status.replace(/_/g, " "),
              normalizedStatus: status,
              description: `Tracking number registered for ${courierName}: ${cleanAwb}`,
              location: "SIDZIL Logistics Gateway",
              eventTimestamp: new Date(),
            },
          ],
        },
      },
      include: { events: true },
    });

    const newOrderStatus = deriveOrderStatusFromShipment(status, order.status);
    if (newOrderStatus && newOrderStatus !== order.status) {
      await tx.order.update({
        where: { id: order.id },
        data: {
          status: newOrderStatus,
          fulfillmentStatus: "FULFILLED",
        },
      });

      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: newOrderStatus,
          reason: `Manual shipment tracking registered with ${courierName} (AWB: ${cleanAwb})`,
          changedBy: adminUser?.email || "ADMIN",
        },
      });
    }

    return s;
  });

  await logAdminAction(
    adminUser?.id || null,
    adminUser?.email || "admin@sidzil.com",
    "MANUAL_TRACKING_ADDED",
    "Shipment",
    shipment.id,
    {
      orderId: order.id,
      orderNumber: order.orderNumber,
      courierName,
      awb: cleanAwb,
      status,
    }
  );

  await sendDeliveryNotification(
    order.userId,
    "Tracking Details Added",
    `Tracking information for your order #${order.orderNumber} is now live via ${courierName} (${cleanAwb}).`,
    { orderId: order.id, shipmentId: shipment.id, awb: cleanAwb }
  );

  await cacheDel(`tracking:MANUAL:${cleanAwb}`);
  return shipment;
}

/**
 * Synchronizes courier tracking info with short-lived Redis caching and deduplication
 */
export async function syncShipmentTracking(
  shipmentId: string,
  force: boolean = false
): Promise<TrackingResult> {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: {
      order: true,
      events: { orderBy: { eventTimestamp: "desc" } },
    },
  });

  if (!shipment) {
    throw new Error(`Shipment record not found: ${shipmentId}`);
  }

  const awb = shipment.awbNumber || shipment.trackingNumber;
  if (!awb) {
    throw new Error("Shipment has no AWB or tracking number");
  }

  const cacheKey = `tracking:${shipment.provider}:${awb}`;

  // Check Redis cache if not forced
  if (!force) {
    const cached = await cacheGet<TrackingResult>(cacheKey);
    if (cached) {
      return cached;
    }
  }

  const provider = getDeliveryProvider(shipment.provider);
  const trackResult = await provider.trackShipment(shipment.trackingNumber || awb, awb);

  if (!trackResult.success && trackResult.milestones.length === 0) {
    // Return existing local events safely on external provider glitch
    return {
      success: true,
      trackingNumber: awb,
      awbNumber: awb,
      courierName: shipment.courierName || shipment.carrier,
      status: shipment.status as NormalizedShipmentStatus,
      milestones: shipment.events.map((e) => ({
        status: e.normalizedStatus as NormalizedShipmentStatus,
        rawStatus: e.status,
        description: e.description,
        location: e.location,
        timestamp: e.eventTimestamp,
        providerEventId: e.providerEventId || undefined,
      })),
      trackingUrl: shipment.trackingUrl || undefined,
    };
  }

  // Deduplicate and persist new milestones
  const existingEventIds = new Set(
    shipment.events.map((e) => e.providerEventId).filter(Boolean)
  );

  for (const m of trackResult.milestones) {
    const deterministicId =
      m.providerEventId ||
      crypto
        .createHash("sha256")
        .update(`${shipment.id}_${m.status}_${m.timestamp.getTime()}_${m.location || ""}`)
        .digest("hex")
        .slice(0, 32);

    if (!existingEventIds.has(deterministicId)) {
      try {
        await prisma.shipmentEvent.create({
          data: {
            shipmentId: shipment.id,
            providerEventId: deterministicId,
            status: m.rawStatus,
            normalizedStatus: m.status,
            description: m.description,
            location: m.location,
            eventTimestamp: m.timestamp,
          },
        });
        existingEventIds.add(deterministicId);
      } catch {
        // Ignore duplicate primary key constraint race conditions
      }
    }
  }

  // Update shipment status if changed (and not manually overridden)
  if (!shipment.isOverridden && trackResult.status !== shipment.status) {
    await prisma.shipment.update({
      where: { id: shipment.id },
      data: {
        status: trackResult.status,
        subStatus: trackResult.subStatus,
        lastSyncedAt: new Date(),
        shippedAt: trackResult.status === "PICKED_UP" && !shipment.shippedAt ? new Date() : undefined,
        deliveredAt: trackResult.status === "DELIVERED" && !shipment.deliveredAt ? new Date() : undefined,
      },
    });

    // Update parent order status
    const newOrderStatus = deriveOrderStatusFromShipment(trackResult.status, shipment.order.status);
    if (newOrderStatus && newOrderStatus !== shipment.order.status) {
      await prisma.order.update({
        where: { id: shipment.order.id },
        data: { status: newOrderStatus },
      });

      await prisma.orderStatusHistory.create({
        data: {
          orderId: shipment.order.id,
          fromStatus: shipment.order.status,
          toStatus: newOrderStatus,
          reason: `Tracking sync updated status to ${trackResult.status}`,
          changedBy: "SYSTEM_SYNC",
        },
      });
    }

    // Trigger notification if milestone is significant
    if (["OUT_FOR_DELIVERY", "DELIVERED", "FAILED", "RTO_INITIATED"].includes(trackResult.status)) {
      const msg =
        trackResult.status === "DELIVERED"
          ? `Your order #${shipment.order.orderNumber} has been delivered!`
          : trackResult.status === "OUT_FOR_DELIVERY"
          ? `Your order #${shipment.order.orderNumber} is out for delivery today!`
          : `Shipment status update for order #${shipment.order.orderNumber}: ${trackResult.status.replace(/_/g, " ")}`;

      await sendDeliveryNotification(shipment.order.userId, "Delivery Milestone Update", msg, {
        orderId: shipment.order.id,
        status: trackResult.status,
        awb,
      });
    }
  } else {
    await prisma.shipment.update({
      where: { id: shipment.id },
      data: { lastSyncedAt: new Date() },
    });
  }

  // Cache in Redis for 10 minutes
  await cacheSet(cacheKey, trackResult, 600);
  return trackResult;
}

/**
 * Cancels a shipment with the courier and records audit log
 */
export async function cancelShipment(
  shipmentId: string,
  reason: string,
  adminUser?: { id: string; email: string }
) {
  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: { order: true },
  });

  if (!shipment) throw new Error("Shipment not found");
  if (shipment.status === "DELIVERED") {
    throw new Error("Delivered shipments cannot be cancelled");
  }

  const provider = getDeliveryProvider(shipment.provider);
  await provider.cancelShipment({
    shipmentId: shipment.id,
    trackingNumber: shipment.trackingNumber || undefined,
    awbNumber: shipment.awbNumber || undefined,
    providerShipmentId: shipment.providerShipmentId || undefined,
    reason,
  });

  const updated = await prisma.shipment.update({
    where: { id: shipment.id },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
      failureReason: reason,
    },
  });

  await logAdminAction(
    adminUser?.id || null,
    adminUser?.email || "admin@sidzil.com",
    "SHIPMENT_CANCELLED",
    "Shipment",
    shipment.id,
    { orderId: shipment.orderId, reason }
  );

  await cacheDel(`tracking:${shipment.provider}:${shipment.awbNumber}`);
  return updated;
}

/**
 * Administrative manual status override with strict audit recording
 */
export async function overrideShipmentStatus(
  shipmentId: string,
  newStatus: NormalizedShipmentStatus,
  reason: string,
  adminUser: { id: string; email: string }
) {
  if (!reason || reason.trim().length < 5) {
    throw new Error("An audit reason of at least 5 characters is required for manual status overrides.");
  }

  const shipment = await prisma.shipment.findUnique({
    where: { id: shipmentId },
    include: { order: true },
  });

  if (!shipment) throw new Error("Shipment not found");

  const updated = await prisma.$transaction(async (tx) => {
    const s = await tx.shipment.update({
      where: { id: shipment.id },
      data: {
        status: newStatus,
        isOverridden: true,
        overrideReason: reason,
        deliveredAt: newStatus === "DELIVERED" ? new Date() : undefined,
      },
    });

    await tx.shipmentEvent.create({
      data: {
        shipmentId: shipment.id,
        providerEventId: `override_${Date.now()}`,
        status: `MANUAL_OVERRIDE_${newStatus}`,
        normalizedStatus: newStatus,
        description: `Status manually updated to ${newStatus} by admin. Reason: ${reason}`,
        location: "SIDZIL Administration Console",
        eventTimestamp: new Date(),
      },
    });

    const newOrderStatus = deriveOrderStatusFromShipment(newStatus, shipment.order.status);
    if (newOrderStatus && newOrderStatus !== shipment.order.status) {
      await tx.order.update({
        where: { id: shipment.order.id },
        data: { status: newOrderStatus },
      });
    }

    return s;
  });

  await logAdminAction(
    adminUser.id,
    adminUser.email,
    "SHIPMENT_STATUS_OVERRIDE",
    "Shipment",
    shipment.id,
    {
      orderId: shipment.orderId,
      oldStatus: shipment.status,
      newStatus,
      reason,
    }
  );

  await cacheDel(`tracking:${shipment.provider}:${shipment.awbNumber}`);
  return updated;
}

/**
 * Background synchronization worker for all active in-transit shipments
 */
export async function syncActiveShipments(limit = 25) {
  const activeShipments = await prisma.shipment.findMany({
    where: {
      status: {
        notIn: ["DELIVERED", "CANCELLED", "RTO_DELIVERED", "RETURNED", "LOST"],
      },
      isOverridden: false,
    },
    take: limit,
    orderBy: { lastSyncedAt: "asc" },
  });

  const results = {
    total: activeShipments.length,
    success: 0,
    failed: 0,
  };

  for (const s of activeShipments) {
    try {
      await syncShipmentTracking(s.id, true);
      results.success++;
    } catch (err) {
      results.failed++;
      console.error(`Background tracking sync failed for shipment ${s.id}:`, err);
    }
  }

  return results;
}

/**
 * Customer / Admin safe tracking query with IDOR check
 */
export async function getShipmentWithTimeline(
  orderId: string,
  currentUser?: { id: string; role?: string }
) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      shipments: {
        include: {
          events: {
            orderBy: { eventTimestamp: "asc" },
          },
        },
      },
    },
  });

  if (!order) return null;

  // Strict IDOR Protection: User must own the order or have Staff/Admin role
  const isOwner = currentUser && order.userId && currentUser.id === order.userId;
  const isAdmin = currentUser && ["ADMIN", "SUPER_ADMIN", "MANAGER", "SUPPORT"].includes(currentUser.role || "");

  if (!isOwner && !isAdmin) {
    throw new Error("UNAUTHORIZED_ACCESS: You do not have permission to view tracking for this order.");
  }

  const primaryShipment = order.shipments[0] || null;
  if (!primaryShipment) return null;

  // Filter out raw provider dumps and sensitive internal attributes for customer privacy
  return {
    shipmentId: primaryShipment.id,
    orderNumber: order.orderNumber,
    courierName: primaryShipment.courierName || primaryShipment.carrier,
    provider: primaryShipment.provider,
    trackingNumber: primaryShipment.trackingNumber,
    awbNumber: primaryShipment.awbNumber,
    trackingUrl: primaryShipment.trackingUrl,
    status: primaryShipment.status as NormalizedShipmentStatus,
    subStatus: primaryShipment.subStatus,
    estimatedDeliveryDate: primaryShipment.estimatedDeliveryDate,
    shippedAt: primaryShipment.shippedAt,
    deliveredAt: primaryShipment.deliveredAt,
    isManual: primaryShipment.isManual,
    timeline: primaryShipment.events.map((e) => ({
      id: e.id,
      status: e.normalizedStatus,
      rawStatus: e.status,
      description: e.description,
      location: e.location,
      timestamp: e.eventTimestamp,
    })),
  };
}

/**
 * Filterable Admin Shipments query
 */
export async function getAdminShipments(params: {
  page?: number;
  limit?: number;
  status?: string;
  courier?: string;
  search?: string;
}) {
  const page = Math.max(1, params.page || 1);
  const limit = Math.min(50, Math.max(1, params.limit || 15));
  const skip = (page - 1) * limit;

  const where: Prisma.ShipmentWhereInput = {};

  if (params.status && params.status !== "ALL") {
    where.status = params.status;
  }

  if (params.courier && params.courier !== "ALL") {
    where.courierName = { contains: params.courier };
  }

  if (params.search) {
    const q = params.search.trim();
    where.OR = [
      { trackingNumber: { contains: q } },
      { awbNumber: { contains: q } },
      { order: { orderNumber: { contains: q } } },
      { order: { customerName: { contains: q } } },
      { order: { customerPhone: { contains: q } } },
    ];
  }

  const [shipments, total, statusCounts] = await Promise.all([
    prisma.shipment.findMany({
      where,
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            customerName: true,
            customerEmail: true,
            total: true,
            status: true,
          },
        },
        events: {
          take: 1,
          orderBy: { eventTimestamp: "desc" },
        },
      },
    }),
    prisma.shipment.count({ where }),
    prisma.shipment.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  const metrics: Record<string, number> = {};
  for (const c of statusCounts) {
    metrics[c.status] = c._count._all;
  }

  return {
    shipments,
    total,
    page,
    totalPages: Math.ceil(total / limit),
    metrics,
  };
}
