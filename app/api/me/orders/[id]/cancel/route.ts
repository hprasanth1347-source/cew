import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";
import { rateLimit } from "@/lib/rate-limit";

const cancelSchema = z.object({
  reason: z.string().trim().min(3, "Please provide a cancellation reason").max(300),
});

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`order_cancel_${user.id}_${ip}`, 5, 60);
    if (!limiter.success) {
      return errorResponse("Too many cancellation attempts. Please slow down.", 429);
    }

    const orderId = params.id;
    if (!orderId) {
      return errorResponse("Order ID required", 400);
    }

    const body = await req.json().catch(() => ({}));
    const validated = cancelSchema.safeParse(body);
    const reason = validated.success ? sanitizeInput(validated.data.reason, 300) : "Customer requested cancellation";

    // Strict IDOR ownership check
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: user.id,
      },
      include: {
        items: true,
      },
    });

    if (!order) {
      return errorResponse("Order not found or permission denied", 404);
    }

    // Business rule check: only PLACED or CONFIRMED can be cancelled
    if (!["PLACED", "CONFIRMED"].includes(order.status)) {
      return errorResponse(
        `Order cannot be cancelled because it is already marked as ${order.status.toLowerCase().replace(/_/g, " ")}. Please contact concierge support if you need assistance.`,
        400
      );
    }

    // Perform cancellation atomically in a Prisma transaction
    const result = await prisma.$transaction(async (tx) => {
      // 1. Update order status
      const updatedOrder = await tx.order.update({
        where: { id: order.id },
        data: {
          status: "CANCELLED",
          paymentStatus: order.paymentStatus === "PAID" ? "REFUNDED" : "FAILED",
        },
      });

      // 2. Restore inventory for each item
      for (const item of order.items) {
        if (item.variantId) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            select: { id: true, stock: true },
          });

          if (variant) {
            const previousStock = variant.stock;
            const newStock = previousStock + item.quantity;

            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: newStock },
            });

            await tx.inventoryTransaction.create({
              data: {
                variantId: item.variantId,
                change: item.quantity,
                reason: "ORDER_CANCELLED",
                previousStock,
                newStock,
              },
            });
          }
        }
      }

      // 3. Create status history record
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "CANCELLED",
          reason,
          changedBy: "CUSTOMER",
        },
      });

      // 4. Create in-app notification for the customer
      await tx.notification.create({
        data: {
          userId: user.id,
          title: `Order #${order.orderNumber} Cancelled`,
          message: `Your order #${order.orderNumber} has been successfully cancelled. ${
            order.paymentStatus === "PAID"
              ? "Any deducted payment will be refunded within 3-5 business days."
              : ""
          }`,
          type: "ORDER",
          channel: "IN_APP",
        },
      });

      // 5. Create Security / Audit Event
      await tx.securityEvent.create({
        data: {
          userId: user.id,
          eventType: "ORDER_CANCELLED",
          ipAddress: ip,
          userAgent: req.headers.get("user-agent") || null,
          metadata: JSON.stringify({
            orderId: order.id,
            orderNumber: order.orderNumber,
            reason,
          }),
        },
      });

      return updatedOrder;
    });

    return successResponse({
      order: result,
      message: "Order has been successfully cancelled.",
    });
  } catch (err: unknown) {
    console.error("Order cancellation error:", err);
    return errorResponse("Failed to cancel order", 500);
  }
}
