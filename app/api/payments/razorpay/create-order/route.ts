import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { createRazorpayOrder } from "@/server/payments";
import { errorResponse, successResponse } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    const { orderId } = await req.json();
    if (!orderId) return errorResponse("Order ID is required", 400);

    const order = await prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) return errorResponse("Order not found", 404);

    const result = await createRazorpayOrder(order.id, order.total);

    // Save gateway order id reference
    await prisma.payment.updateMany({
      where: { orderId: order.id },
      data: { orderIdRef: result.gatewayOrderId },
    });

    return successResponse(result);
  } catch (err: any) {
    console.error("Create payment order error:", err);
    return errorResponse("Failed to initiate gateway payment", 500);
  }
}
