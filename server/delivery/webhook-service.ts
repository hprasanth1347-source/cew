import { prisma } from "@/lib/prisma";
import { cacheDel } from "@/lib/redis";
import { getDeliveryProvider } from "@/lib/delivery/factory";
import { deriveOrderStatusFromShipment } from "@/lib/delivery/status-normalizer";
import { logAdminAction } from "@/server/audit";

export interface WebhookProcessingResult {
  success: boolean;
  message: string;
  shipmentId?: string;
  orderId?: string;
  status?: string;
}

export async function processDeliveryWebhook(
  providerName: string,
  rawBody: string,
  headers: Record<string, string | string[] | undefined>
): Promise<WebhookProcessingResult> {
  const provider = getDeliveryProvider(providerName);

  // 1. Verify Webhook Signature if secret configured
  const secretKey =
    providerName.toUpperCase() === "SHIPROCKET"
      ? process.env.SHIPROCKET_WEBHOOK_SECRET
      : providerName.toUpperCase() === "DELHIVERY"
      ? process.env.DELHIVERY_WEBHOOK_SECRET
      : process.env.DELIVERY_WEBHOOK_SECRET;

  const signatureHeader =
    headers["x-shiprocket-signature"] ||
    headers["x-delhivery-signature"] ||
    headers["x-webhook-signature"] ||
    headers["x-signature"];

  const signature = Array.isArray(signatureHeader) ? signatureHeader[0] : signatureHeader;

  if (secretKey && signature) {
    const isValid = provider.verifyWebhookSignature(rawBody, signature, secretKey);
    if (!isValid) {
      await logAdminAction(
        null,
        "webhook@security.sidzil.com",
        "WEBHOOK_SIGNATURE_REJECTED",
        "DeliveryWebhook",
        undefined,
        { provider: providerName, reason: "Invalid HMAC signature" }
      );
      throw new Error("UNAUTHORIZED_WEBHOOK: Cryptographic signature mismatch");
    }
  }

  // 2. Parse Payload safely
  let payload: unknown = null;
  try {
    payload = typeof rawBody === "string" ? JSON.parse(rawBody) : rawBody;
  } catch {
    throw new Error("MALFORMED_WEBHOOK_BODY: Request is not valid JSON");
  }

  // 3. Normalize Event
  const normalizedEvent = await provider.handleWebhook(payload);
  if (!normalizedEvent) {
    return {
      success: true,
      message: "Webhook event ignored: Not a recognized delivery status payload.",
    };
  }

  // 4. Locate corresponding shipment in database
  const awb = normalizedEvent.awbNumber || normalizedEvent.trackingNumber;
  if (!awb && !normalizedEvent.providerShipmentId) {
    return {
      success: false,
      message: "Webhook payload contained neither AWB nor Provider Shipment ID.",
    };
  }

  const shipment = await prisma.shipment.findFirst({
    where: {
      OR: [
        ...(awb ? [{ awbNumber: awb }, { trackingNumber: awb }] : []),
        ...(normalizedEvent.providerShipmentId
          ? [{ providerShipmentId: normalizedEvent.providerShipmentId }]
          : []),
      ],
    },
    include: {
      order: true,
    },
  });

  if (!shipment) {
    await logAdminAction(
      null,
      "webhook@delivery.sidzil.com",
      "WEBHOOK_UNMATCHED_SHIPMENT",
      "DeliveryWebhook",
      undefined,
      { provider: providerName, awb }
    );
    return {
      success: true,
      message: `No active shipment matching AWB ${awb} in SIDZIL database.`,
    };
  }

  // 5. Idempotent Event Deduplication
  const existingEvent = await prisma.shipmentEvent.findUnique({
    where: {
      shipmentId_providerEventId: {
        shipmentId: shipment.id,
        providerEventId: normalizedEvent.providerEventId,
      },
    },
  });

  if (existingEvent) {
    return {
      success: true,
      message: "Idempotent duplicate: Webhook event already processed.",
      shipmentId: shipment.id,
      orderId: shipment.orderId,
    };
  }

  // 6. Record ShipmentEvent & update Shipment/Order statuses atomically
  await prisma.$transaction(async (tx) => {
    await tx.shipmentEvent.create({
      data: {
        shipmentId: shipment.id,
        providerEventId: normalizedEvent.providerEventId,
        status: normalizedEvent.rawStatus,
        normalizedStatus: normalizedEvent.status,
        description: normalizedEvent.description,
        location: normalizedEvent.location,
        eventTimestamp: normalizedEvent.timestamp,
        rawProviderEvent: JSON.stringify(normalizedEvent.rawPayload),
      },
    });

    if (!shipment.isOverridden) {
      await tx.shipment.update({
        where: { id: shipment.id },
        data: {
          status: normalizedEvent.status,
          subStatus: normalizedEvent.rawStatus,
          lastSyncedAt: new Date(),
          deliveredAt:
            normalizedEvent.status === "DELIVERED" && !shipment.deliveredAt
              ? new Date()
              : undefined,
        },
      });

      const newOrderStatus = deriveOrderStatusFromShipment(
        normalizedEvent.status,
        shipment.order.status
      );

      if (newOrderStatus && newOrderStatus !== shipment.order.status) {
        await tx.order.update({
          where: { id: shipment.order.id },
          data: { status: newOrderStatus },
        });

        await tx.orderStatusHistory.create({
          data: {
            orderId: shipment.order.id,
            fromStatus: shipment.order.status,
            toStatus: newOrderStatus,
            reason: `Webhook from ${providerName} updated status to ${normalizedEvent.status}`,
            changedBy: `WEBHOOK_${providerName}`,
          },
        });
      }
    }
  });

  // 7. Customer in-app notification if status is an important milestone
  if (
    ["OUT_FOR_DELIVERY", "DELIVERED", "FAILED", "RTO_INITIATED", "PICKED_UP"].includes(
      normalizedEvent.status
    )
  ) {
    const title =
      normalizedEvent.status === "DELIVERED"
        ? "Order Delivered!"
        : normalizedEvent.status === "OUT_FOR_DELIVERY"
        ? "Out for Delivery Today"
        : "Shipment Update";

    const msg =
      normalizedEvent.status === "DELIVERED"
        ? `Your SIDZIL order #${shipment.order.orderNumber} has been delivered.`
        : normalizedEvent.status === "OUT_FOR_DELIVERY"
        ? `Your courier executive is out for delivery with order #${shipment.order.orderNumber}.`
        : `Shipment for order #${shipment.order.orderNumber} is now: ${normalizedEvent.status.replace(/_/g, " ")}.`;

    if (shipment.order.userId) {
      try {
        await prisma.notification.create({
          data: {
            userId: shipment.order.userId,
            title,
            message: msg,
            type: "ORDER",
            channel: "IN_APP",
            metadata: JSON.stringify({
              orderId: shipment.order.id,
              shipmentId: shipment.id,
              status: normalizedEvent.status,
              awb,
            }),
          },
        });
      } catch (notifErr) {
        console.error("Failed to insert webhook notification:", notifErr);
      }
    }
  }

  // Invalidate cache
  await cacheDel(`tracking:${shipment.provider}:${awb}`);

  await logAdminAction(
    null,
    `webhook@${providerName.toLowerCase()}.sidzil.com`,
    "WEBHOOK_PROCESSED",
    "Shipment",
    shipment.id,
    {
      provider: providerName,
      awb,
      status: normalizedEvent.status,
      orderNumber: shipment.order.orderNumber,
    }
  );

  return {
    success: true,
    message: `Shipment updated to ${normalizedEvent.status}`,
    shipmentId: shipment.id,
    orderId: shipment.orderId,
    status: normalizedEvent.status,
  };
}
