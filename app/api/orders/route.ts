import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { rateLimitDistributed } from "@/lib/rate-limit";
import { sanitizeInput } from "@/lib/security-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const { searchParams } = new URL(req.url);
    const rawOrderNumber = searchParams.get("orderNumber");

    // Guest lookup by exact order number + customer email
    if (!user && rawOrderNumber) {
      // Rate limit guest lookup to prevent order number scraping / PII harvesting
      const limiter = await rateLimitDistributed(`guest_order_${ip}`, 5, 60);
      if (!limiter.success) {
        return errorResponse("Too many order lookup attempts. Please wait a minute.", 429);
      }

      const email = searchParams.get("email");
      if (!email) return errorResponse("Email is required for guest order lookup", 400);

      const orderNumber = sanitizeInput(rawOrderNumber.trim(), 40);
      const normalizedEmail = email.toLowerCase().trim();

      const order = await prisma.order.findFirst({
        where: {
          orderNumber,
          customerEmail: normalizedEmail,
        },
        include: {
          items: true,
          payments: { select: { gateway: true, status: true, createdAt: true } },
        },
      });

      if (!order) return errorResponse("Order not found with provided credentials", 404);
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
  } catch (err: unknown) {
    console.error("Orders fetch error:", err);
    return errorResponse("Failed to fetch orders", 500);
  }
}
