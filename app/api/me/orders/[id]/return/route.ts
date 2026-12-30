import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";
import { rateLimit } from "@/lib/rate-limit";

const returnSchema = z.object({
  reason: z.string().trim().min(3, "Please select or provide a return reason").max(100),
  notes: z.string().trim().max(500).optional(),
  items: z
    .array(
      z.object({
        orderItemId: z.string().min(1),
        quantity: z.number().int().min(1).default(1),
        reason: z.string().max(100).optional(),
      })
    )
    .min(1, "Please select at least one item to return"),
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
    const limiter = rateLimit(`order_return_${user.id}_${ip}`, 5, 60);
    if (!limiter.success) {
      return errorResponse("Too many return requests. Please wait.", 429);
    }

    const orderId = params.id;
    if (!orderId) {
      return errorResponse("Order ID required", 400);
    }

    const body = await req.json();
    const validated = returnSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid return request", 400, validated.error.flatten().fieldErrors);
    }

    const { reason, notes, items } = validated.data;

    // Verify order ownership
    const order = await prisma.order.findFirst({
      where: {
        id: orderId,
        userId: user.id,
      },
      include: {
        items: true,
        returnRequests: true,
      },
    });

    if (!order) {
      return errorResponse("Order not found or permission denied", 404);
    }

    if (order.status !== "DELIVERED") {
      return errorResponse("Returns can only be requested for delivered orders", 400);
    }

    if (order.returnRequests.some((r) => ["REQUESTED", "APPROVED", "PICKUP"].includes(r.status))) {
      return errorResponse("An active return request is already in progress for this order", 400);
    }

    const cleanReason = sanitizeInput(reason, 100);
    const cleanNotes = notes ? sanitizeInput(notes, 500) : null;

    const returnRequest = await prisma.$transaction(async (tx) => {
      const createdReturn = await tx.returnRequest.create({
        data: {
          orderId: order.id,
          userId: user.id,
          reason: cleanReason,
          notes: cleanNotes,
          status: "REQUESTED",
          items: {
            create: items.map((i) => ({
              orderItemId: i.orderItemId,
              quantity: i.quantity,
              reason: i.reason ? sanitizeInput(i.reason, 100) : cleanReason,
            })),
          },
        },
        include: {
          items: true,
        },
      });

      // Update order status
      await tx.order.update({
        where: { id: order.id },
        data: { status: "RETURN_REQUESTED" },
      });

      // Status history
      await tx.orderStatusHistory.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: "RETURN_REQUESTED",
          reason: `Customer requested return: ${cleanReason}`,
          changedBy: "CUSTOMER",
        },
      });

      // In-app notification
      await tx.notification.create({
        data: {
          userId: user.id,
          title: `Return Requested: Order #${order.orderNumber}`,
          message: `Your return request for Order #${order.orderNumber} has been received. Our team will review and coordinate pickup.`,
          type: "ORDER",
          channel: "IN_APP",
        },
      });

      return createdReturn;
    });

    return successResponse({
      returnRequest,
      message: "Return request submitted successfully.",
    });
  } catch (err: unknown) {
    console.error("Return request error:", err);
    return errorResponse("Failed to submit return request", 500);
  }
}
