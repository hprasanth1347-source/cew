import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category")?.toUpperCase() || "ALL";
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
    const limit = Math.min(50, Math.max(1, parseInt(searchParams.get("limit") || "15", 10)));

    const where: Prisma.NotificationWhereInput = {
      userId: user.id,
    };

    if (category && category !== "ALL") {
      if (category === "OFFERS") {
        where.type = "PROMOTION";
      } else if (category === "SHIPPING") {
        where.OR = [
          { type: "SHIPPING" },
          { message: { contains: "Shipped" } },
          { message: { contains: "Delivery" } },
        ];
      } else if (category === "PAYMENTS") {
        where.OR = [
          { type: "PAYMENT" },
          { message: { contains: "Payment" } },
          { message: { contains: "Refund" } },
        ];
      } else {
        where.type = category;
      }
    }

    const [total, unreadCount, notifications] = await Promise.all([
      prisma.notification.count({ where }),
      prisma.notification.count({ where: { userId: user.id, isRead: false } }),
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return successResponse({
      notifications: notifications.map((n) => {
        let metaObj: Record<string, unknown> | null = null;
        try {
          metaObj = n.metadata ? (JSON.parse(n.metadata) as Record<string, unknown>) : null;
        } catch {
          metaObj = null;
        }

        return {
          id: n.id,
          title: n.title,
          message: n.message,
          type: n.type,
          channel: n.channel,
          isRead: n.isRead,
          metadata: metaObj,
          createdAt: n.createdAt,
        };
      }),
      unreadCount,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit) || 1,
      },
    });
  } catch (err: unknown) {
    console.error("Notifications fetch error:", err);
    return errorResponse("Failed to fetch notifications", 500);
  }
}
