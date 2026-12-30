import { NextRequest } from "next/server";
import { requirePermission, requireSuperAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { sendEmail } from "@/server/email";
import { errorResponse, successResponse } from "@/lib/api-response";
import { sanitizeInput } from "@/lib/security-guard";

// Legal server-side order state transitions
const VALID_TRANSITIONS: Record<string, string[]> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: ["RETURN_REQUESTED", "REFUNDED"],
  RETURN_REQUESTED: ["REFUNDED", "DELIVERED"],
  CANCELLED: [], // Terminal state
  REFUNDED: [],  // Terminal state
};

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requirePermission("orders.read");
  if (!admin) return errorResponse("Forbidden: Insufficient permissions", 403);

  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      items: { include: { variant: { include: { product: true } } } },
      payments: true,
      user: { select: { id: true, name: true, email: true, phone: true } },
    },
  });

  if (!order) return errorResponse("Order not found", 404);
  return successResponse({ order });
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requirePermission("orders.update");
  if (!admin) return errorResponse("Forbidden: Insufficient permissions", 403);

  try {
    const { status, notes } = await req.json();

    const existingOrder = await prisma.order.findUnique({
      where: { id: params.id },
      include: { items: true },
    });

    if (!existingOrder) return errorResponse("Order not found", 404);

    if (status) {
      // Refund permission check
      if (status === "REFUNDED") {
        const hasRefundPerm = await requirePermission("orders.refund");
        if (!hasRefundPerm) {
          return errorResponse("Forbidden: Requires orders.refund permission to refund orders.", 403);
        }
      }

      // State machine validation
      const allowedNextStates = VALID_TRANSITIONS[existingOrder.status] || [];
      if (status !== existingOrder.status && !allowedNextStates.includes(status)) {
        return errorResponse(
          `Invalid state transition: Cannot change order status from ${existingOrder.status} to ${status}.`,
          400
        );
      }
    }

    // If order is cancelled, restore variant stock and log inventory adjustments atomically
    if (status === "CANCELLED" && existingOrder.status !== "CANCELLED") {
      await prisma.$transaction(async (tx) => {
        for (const item of existingOrder.items) {
          if (item.variantId) {
            const variant = await tx.productVariant.findUnique({
              where: { id: item.variantId },
            });

            if (variant) {
              const restoredStock = variant.stock + item.quantity;
              await tx.productVariant.update({
                where: { id: variant.id },
                data: { stock: restoredStock },
              });

              await tx.inventoryTransaction.create({
                data: {
                  variantId: variant.id,
                  change: item.quantity,
                  reason: "ORDER_CANCELLED",
                  previousStock: variant.stock,
                  newStock: restoredStock,
                },
              });
            }
          }
        }
      });
    }

    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        ...(status ? { status } : {}),
        ...(notes !== undefined ? { notes: sanitizeInput(String(notes), 500) } : {}),
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "ORDER_STATUS_CHANGED",
      "Order",
      order.id,
      { orderNumber: order.orderNumber, previousStatus: existingOrder.status, newStatus: status }
    );

    // Status update email to customer
    if (status && ["CONFIRMED", "SHIPPED", "DELIVERED", "CANCELLED", "REFUNDED"].includes(status)) {
      sendEmail({
        to: order.customerEmail,
        subject: `Update on your SIDZIL Order #${order.orderNumber}: ${status.replace(/_/g, " ")}`,
        html: `
          <div style="font-family: sans-serif; background: #FAF9F6; padding: 30px; color: #2B1B14;">
            <h2 style="color: #6B4633;">Order #${order.orderNumber} Status: ${status.replace(/_/g, " ")}</h2>
            <p>Your order status has been updated to <strong>${status.replace(/_/g, " ")}</strong>.</p>
            <p>You can check full order details anytime in your SIDZIL member account.</p>
          </div>
        `,
      }).catch(console.error);
    }

    return successResponse({ order });
  } catch (err: unknown) {
    console.error("Order status update error:", err);
    return errorResponse("Failed to update order", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  // Only Super Admins may permanently purge order records
  const superAdmin = await requireSuperAdmin();
  if (!superAdmin) return errorResponse("Forbidden: Super Administrator access required for order deletion", 403);

  try {
    const existing = await prisma.order.findUnique({
      where: { id: params.id },
      select: { orderNumber: true },
    });

    if (!existing) return errorResponse("Order not found", 404);

    await prisma.order.delete({
      where: { id: params.id },
    });

    await logAdminAction(
      superAdmin.id,
      superAdmin.email,
      "ORDER_DELETED",
      "Order",
      params.id,
      { orderNumber: existing.orderNumber }
    );

    return successResponse({ deleted: true });
  } catch (err: unknown) {
    console.error("Order deletion error:", err);
    return errorResponse("Failed to delete order", 500);
  }
}
