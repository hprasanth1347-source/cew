import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const orderNumber = searchParams.get("orderNumber");

    // Guest lookup by exact order number + customer email
    if (!user && orderNumber) {
      const email = searchParams.get("email");
      if (!email) return errorResponse("Email required for guest order lookup", 400);

      const order = await prisma.order.findFirst({
        where: {
          orderNumber,
          customerEmail: email.toLowerCase(),
        },
        include: {
          items: true,
          payments: { select: { gateway: true, status: true, createdAt: true } },
        },
      });

      if (!order) return errorResponse("Order not found", 404);
      return successResponse({ orders: [order] });
    }

    if (!user) return errorResponse("Unauthorized", 401);

    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: {
        items: true,
        payments: { select: { gateway: true, status: true, createdAt: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return successResponse({ orders });
  } catch (err: any) {
    return errorResponse("Failed to fetch orders", 500);
  }
}
