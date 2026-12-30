import { prisma } from "@/lib/prisma";
import { cacheGet, cacheSet, invalidateProductCache } from "@/lib/redis";
import { logAdminAction } from "@/server/audit";

export const DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES = 30;
const OPPORTUNISTIC_CLEANUP_CACHE_KEY = "orders:abandoned-cleanup:cooldown";
const OPPORTUNISTIC_COOLDOWN_SECONDS = 300;
let lastMemoryCleanupAt = 0;

export function computeAbandonedCutoff(
  timeoutMinutes: number = DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES,
  now: Date = new Date()
): Date {
  const safeMinutes = Number.isFinite(timeoutMinutes)
    ? Math.max(1, Math.min(1440, Math.floor(timeoutMinutes)))
    : DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES;
  return new Date(now.getTime() - safeMinutes * 60 * 1000);
}

export function buildVariantRestockMap(
  items: Array<{ variantId: string | null; quantity: number }>
): Map<string, number> {
  const restockMap = new Map<string, number>();
  for (const item of items) {
    if (!item.variantId || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      continue;
    }
    restockMap.set(item.variantId, (restockMap.get(item.variantId) || 0) + item.quantity);
  }
  return restockMap;
}

export interface AbandonedOrderCandidate {
  status: string;
  paymentStatus: string;
  createdAt: Date;
  payments: Array<{ gateway: string; status: string }>;
}

export function isEligibleAbandonedRazorpayOrder(
  order: AbandonedOrderCandidate,
  cutoff: Date
): boolean {
  if (order.status !== "PLACED" || order.paymentStatus !== "PENDING") {
    return false;
  }
  if (order.createdAt >= cutoff) {
    return false;
  }
  const hasPendingRazorpay = order.payments.some(
    (p) => p.gateway === "RAZORPAY" && p.status === "PENDING"
  );
  const hasSettledPayment = order.payments.some(
    (p) => p.status === "SUCCESS" || p.status === "REFUNDED"
  );
  return hasPendingRazorpay && !hasSettledPayment;
}

export interface AbandonedCleanupResult {
  scanned: number;
  cancelledCount: number;
  restockedUnits: number;
  cancelledOrderNumbers: string[];
  timeoutMinutes: number;
  cutoffIso: string;
}

/**
 * Cancels unpaid Razorpay orders older than timeoutMinutes, marks pending Razorpay
 * payment attempts as FAILED, restores reserved variant stock, and records inventory
 * + order status history atomically per order.
 */
export async function releaseAbandonedRazorpayOrders(options?: {
  timeoutMinutes?: number;
  limit?: number;
  actorId?: string;
  actorEmail?: string;
}): Promise<AbandonedCleanupResult> {
  const timeoutMinutes = Number.isFinite(options?.timeoutMinutes)
    ? Math.max(1, Math.min(1440, Math.floor(options!.timeoutMinutes!)))
    : DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES;
  const limit = Number.isFinite(options?.limit)
    ? Math.max(1, Math.min(100, Math.floor(options!.limit!)))
    : 50;
  const cutoff = computeAbandonedCutoff(timeoutMinutes);

  const candidates = await prisma.order.findMany({
    where: {
      status: "PLACED",
      paymentStatus: "PENDING",
      createdAt: { lt: cutoff },
      payments: {
        some: { gateway: "RAZORPAY", status: "PENDING" },
        none: { status: { in: ["SUCCESS", "REFUNDED"] } },
      },
    },
    include: {
      items: {
        select: {
          variantId: true,
          quantity: true,
        },
      },
      couponUsages: {
        select: {
          id: true,
          couponId: true,
        },
      },
    },
    orderBy: { createdAt: "asc" },
    take: limit,
  });

  let cancelledCount = 0;
  let restockedUnits = 0;
  const cancelledOrderNumbers: string[] = [];

  for (const candidate of candidates) {
    if (!isEligibleAbandonedRazorpayOrder(candidate as unknown as AbandonedOrderCandidate, cutoff)) {
      continue;
    }

    const restockMap = buildVariantRestockMap(candidate.items);

    const txResult = await prisma.$transaction(async (tx) => {
      // Concurrency guard: only cancel if order is still PLACED and PENDING
      const updated = await tx.order.updateMany({
        where: {
          id: candidate.id,
          status: "PLACED",
          paymentStatus: "PENDING",
        },
        data: {
          status: "CANCELLED",
          paymentStatus: "FAILED",
          notes: candidate.notes
            ? `${candidate.notes}\n[System] Automatically cancelled after ${timeoutMinutes}m unpaid Razorpay timeout.`
            : `[System] Automatically cancelled after ${timeoutMinutes}m unpaid Razorpay timeout.`,
        },
      });

      if (updated.count === 0) {
        return { cancelled: false, orderRestocked: 0 };
      }

      await tx.payment.updateMany({
        where: {
          orderId: candidate.id,
          gateway: "RAZORPAY",
          status: "PENDING",
        },
        data: {
          status: "FAILED",
        },
      });

      let orderRestocked = 0;
      for (const [variantId, qty] of Array.from(restockMap.entries())) {
        const variant = await tx.productVariant.findUnique({
          where: { id: variantId },
          select: { id: true, stock: true },
        });
        if (!variant) continue;

        await tx.productVariant.update({
          where: { id: variantId },
          data: { stock: { increment: qty } },
        });

        await tx.inventoryTransaction.create({
          data: {
            variantId,
            change: qty,
            reason: "RESERVATION_RELEASE",
            previousStock: variant.stock,
            newStock: variant.stock + qty,
          },
        });

        orderRestocked += qty;
      }

      for (const usage of candidate.couponUsages) {
        await tx.coupon.updateMany({
          where: { id: usage.couponId, usedCount: { gt: 0 } },
          data: { usedCount: { decrement: 1 } },
        });
        await tx.couponUsage.deleteMany({
          where: { id: usage.id },
        });
      }

      await tx.orderStatusHistory.create({
        data: {
          orderId: candidate.id,
          fromStatus: "PLACED",
          toStatus: "CANCELLED",
          reason: `Unpaid Razorpay checkout expired after ${timeoutMinutes} minutes; reserved inventory released.`,
          changedBy: options?.actorEmail || "SYSTEM",
        },
      });

      return { cancelled: true, orderRestocked };
    });

    if (txResult.cancelled) {
      cancelledCount += 1;
      restockedUnits += txResult.orderRestocked;
      cancelledOrderNumbers.push(candidate.orderNumber);
    }
  }

  if (cancelledCount > 0) {
    await invalidateProductCache();
    await logAdminAction(
      options?.actorId || "system",
      options?.actorEmail || "system@sidzil.com",
      "ABANDONED_ORDERS_RELEASED",
      "Order",
      cancelledOrderNumbers.join(","),
      {
        cancelledCount,
        restockedUnits,
        timeoutMinutes,
        cutoffIso: cutoff.toISOString(),
      }
    );
  }

  return {
    scanned: candidates.length,
    cancelledCount,
    restockedUnits,
    cancelledOrderNumbers,
    timeoutMinutes,
    cutoffIso: cutoff.toISOString(),
  };
}

/**
 * Non-blocking cooldown-protected cleanup trigger so abandoned orders still release
 * stock periodically even when an external cron scheduler is not configured.
 */
export function triggerOpportunisticAbandonedCleanup(
  timeoutMinutes: number = DEFAULT_ABANDONED_ORDER_TIMEOUT_MINUTES
): void {
  const nowMs = Date.now();
  if (nowMs - lastMemoryCleanupAt < OPPORTUNISTIC_COOLDOWN_SECONDS * 1000) {
    return;
  }
  lastMemoryCleanupAt = nowMs;

  void (async () => {
    try {
      const recentlyRan = await cacheGet<number>(OPPORTUNISTIC_CLEANUP_CACHE_KEY);
      if (recentlyRan) return;
      await cacheSet(OPPORTUNISTIC_CLEANUP_CACHE_KEY, nowMs, OPPORTUNISTIC_COOLDOWN_SECONDS);
      await releaseAbandonedRazorpayOrders({ timeoutMinutes, limit: 25 });
    } catch (err) {
      console.error("Opportunistic abandoned order cleanup failed:", err);
    }
  })();
}
