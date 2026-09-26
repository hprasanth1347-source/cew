import { NextRequest } from "next/server";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { sendEmail } from "@/server/email";
import { errorResponse, successResponse } from "@/lib/api-response";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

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
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const { status, notes } = await req.json();

    const allowedStatuses = [
      "PLACED",
      "CONFIRMED",
      "PACKED",
      "SHIPPED",
      "OUT_FOR_DELIVERY",
      "DELIVERED",
      "CANCELLED",
      "RETURN_REQUESTED",
      "REFUNDED",
    ];

    if (status && !allowedStatuses.includes(status)) {
      return errorResponse("Invalid order status", 400);
    }

    const order = await prisma.order.update({
      where: { id: params.id },
      data: {
        ...(status ? { status } : {}),
        ...(notes !== undefined ? { notes } : {}),
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "ORDER_STATUS_CHANGED",
      "Order",
      order.id,
      { orderNumber: order.orderNumber, newStatus: status }
    );

    // Optional status update email to customer
    if (status && ["CONFIRMED", "SHIPPED", "DELIVERED"].includes(status)) {
      sendEmail({
        to: order.customerEmail,
        subject: `Update on your SIDZIL Order #${order.orderNumber}: ${status}`,
        html: `
          <div style="font-family: sans-serif; background: #FFF9F1; padding: 30px; color: #2B1B14;">
            <h2 style="color: #6B4633;">Order #${order.orderNumber} Status: ${status}</h2>
            <p>Your order status has been updated to <strong>${status}</strong>.</p>
            <p>Log in to your SIDZIL account anytime to track your package live.</p>
          </div>
        `,
      }).catch(console.error);
    }

    return successResponse({ order });
  } catch (err: any) {
    return errorResponse("Failed to update order", 500);
  }
}
