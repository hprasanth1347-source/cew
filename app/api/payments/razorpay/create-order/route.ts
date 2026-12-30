import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { canAccessResource, isStaffRole } from "@/lib/rbac";
import { createRazorpayOrder } from "@/server/payments";
import { isStoreMaintenanceMode } from "@/server/shipping-config";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const ip = req.headers.get("x-forwarded-for") || "unknown";

    const limiter = await RateLimiters.checkout(ip, user?.id);
    if (!limiter.success) {
      return errorResponse("Too many payment initialization requests. Please wait a moment.", 429);
    }

    if (await isStoreMaintenanceMode()) {
      if (!user || !isStaffRole(user.role)) {
        return errorResponse(
          "Storefront is temporarily undergoing scheduled maintenance. Payments are paused.",
          503
        );
      }
    }

    const { orderId } = await req.json();
    if (!orderId) return errorResponse("Order ID is required", 400);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) return errorResponse("Order not found", 404);

    // IDOR / BOLA Check: Verify user owns the order or is staff with orders.update permission
    if (order.userId) {
      const allowed = canAccessResource(user, order.userId, "orders.update");
      if (!allowed) {
        return errorResponse("Forbidden: You do not have permission to pay for this order.", 403);
      }
    }

    // Ensure order is in payable state (not already paid/cancelled)
    if (order.status === "CONFIRMED" || order.status === "DELIVERED") {
      return errorResponse("This order has already been paid and confirmed.", 400);
    }
    if (order.status === "CANCELLED" || order.status === "REFUNDED") {
      return errorResponse("Cannot initiate payment for a cancelled or refunded order.", 400);
    }

    const result = await createRazorpayOrder(order.id, order.total);

    // Save gateway order id reference
    await prisma.payment.updateMany({
      where: { orderId: order.id },
      data: { orderIdRef: result.gatewayOrderId },
    });

    return successResponse(result);
  } catch (err: unknown) {
    console.error("Create payment order error:", err);
    return errorResponse("Failed to initiate gateway payment", 500);
  }
}
