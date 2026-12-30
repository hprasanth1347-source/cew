import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";
import { sanitizeInput } from "@/lib/security-guard";
import { invalidateProductCache } from "@/lib/redis";

const RETURN_STATUSES = [
  "REQUESTED",
  "APPROVED",
  "REJECTED",
  "PICKUP",
  "RECEIVED",
  "REFUNDED",
  "CANCELLED",
] as const;

const updateReturnSchema = z.object({
  id: z.string().min(1),
  status: z.enum(RETURN_STATUSES),
  notes: z.string().max(500).optional(),
  refundAmount: z.number().min(0).optional(),
});

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requirePermission("orders.read");
  if (!admin) return errorResponse("Forbidden", 403);

  const returns = await prisma.returnRequest.findMany({
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          customerEmail: true,
          customerPhone: true,
          total: true,
          status: true,
          paymentStatus: true,
          items: {
            select: {
              id: true,
              productName: true,
              variantInfo: true,
              unitPrice: true,
              quantity: true,
            },
          },
        },
      },
      items: true,
      user: {
        select: { id: true, name: true, email: true },
      },
    },
    orderBy: { requestedAt: "desc" },
  });

  return successResponse({ returns });
}

export async function PATCH(req: NextRequest) {
  const admin = await requirePermission("orders.update");
  if (!admin) return errorResponse("Forbidden: Insufficient permissions", 403);

  try {
    const body = await req.json();
    const validated = updateReturnSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid return update payload", 400, validated.error.flatten().fieldErrors);
    }

    const { id, status, notes, refundAmount } = validated.data;

    if (status === "REFUNDED") {
      const canRefund = await requirePermission("orders.refund");
      if (!canRefund) {
        return errorResponse("Forbidden: Requires orders.refund permission to process refunds.", 403);
      }
    }

    const existing = await prisma.returnRequest.findUnique({
      where: { id },
      include: {
        items: true,
        order: {
          include: {
            items: true,
            payments: true,
            refunds: true,
          },
        },
      },
    });

    if (!existing) {
      return errorResponse("Return request not found", 404);
    }

    const now = new Date();
    const sanitizedNotes = notes !== undefined ? sanitizeInput(notes, 500) : existing.notes;
    let didRestock = false;

    const updatedReturn = await prisma.$transaction(async (tx) => {
      const ret = await tx.returnRequest.update({
        where: { id },
        data: {
          status,
          ...(notes !== undefined ? { notes: sanitizedNotes } : {}),
          ...(status === "APPROVED" && !existing.approvedAt ? { approvedAt: now } : {}),
          ...(status === "REJECTED" && !existing.rejectedAt ? { rejectedAt: now } : {}),
          ...(status === "RECEIVED" && !existing.receivedAt ? { receivedAt: now } : {}),
          ...((status === "REFUNDED" || status === "REJECTED" || status === "CANCELLED") &&
          !existing.completedAt
            ? { completedAt: now }
            : {}),
        },
      });

      if (status === "REFUNDED" && existing.status !== "REFUNDED") {
        // Restore inventory for returned items
        for (const retItem of existing.items) {
          const orderItem = existing.order.items.find((oi) => oi.id === retItem.orderItemId);
          if (!orderItem?.variantId) continue;

          const variant = await tx.productVariant.findUnique({
            where: { id: orderItem.variantId },
            select: { id: true, stock: true },
          });
          if (!variant) continue;

          const qtyToRestore = Math.min(retItem.quantity, orderItem.quantity);
          if (qtyToRestore <= 0) continue;

          await tx.productVariant.update({
            where: { id: variant.id },
            data: { stock: { increment: qtyToRestore } },
          });

          await tx.inventoryTransaction.create({
            data: {
              variantId: variant.id,
              change: qtyToRestore,
              reason: "RETURN_REFUND",
              previousStock: variant.stock,
              newStock: variant.stock + qtyToRestore,
            },
          });

          didRestock = true;
        }

        // Compute refund amount (capped at order total)
        const computedAmount =
          refundAmount !== undefined
            ? Math.min(existing.order.total, Math.max(0, refundAmount))
            : existing.order.total;

        if (existing.order.refunds.length === 0) {
          const paidPayment = existing.order.payments.find((p) => p.status === "SUCCESS");
          await tx.refund.create({
            data: {
              orderId: existing.orderId,
              paymentId: paidPayment?.paymentId || null,
              amount: computedAmount,
              currency: existing.order.currency,
              reason: existing.reason,
              status: "PROCESSED",
            },
          });
        }

        if (existing.order.status !== "REFUNDED") {
          await tx.order.update({
            where: { id: existing.orderId },
            data: {
              status: "REFUNDED",
              paymentStatus: "REFUNDED",
            },
          });

          await tx.orderStatusHistory.create({
            data: {
              orderId: existing.orderId,
              fromStatus: existing.order.status,
              toStatus: "REFUNDED",
              reason: `Return request #${existing.id.slice(-6)} refunded by ${admin.email}`,
              changedBy: admin.email,
            },
          });
        }
      } else if (status === "REJECTED" && existing.order.status === "RETURN_REQUESTED") {
        await tx.order.update({
          where: { id: existing.orderId },
          data: { status: "DELIVERED" },
        });
        await tx.orderStatusHistory.create({
          data: {
            orderId: existing.orderId,
            fromStatus: "RETURN_REQUESTED",
            toStatus: "DELIVERED",
            reason: `Return request rejected: ${sanitizedNotes || "Did not meet return criteria"}`,
            changedBy: admin.email,
          },
        });
      }

      return ret;
    });

    if (didRestock) {
      await invalidateProductCache();
    }

    await logAdminAction(
      admin.id,
      admin.email,
      "RETURN_REQUEST_UPDATED",
      "ReturnRequest",
      id,
      {
        orderNumber: existing.order.orderNumber,
        previousStatus: existing.status,
        newStatus: status,
      }
    );

    return successResponse({ returnRequest: updatedReturn });
  } catch (err: unknown) {
    console.error("Update return request error:", err);
    return errorResponse("Failed to update return request", 500);
  }
}
