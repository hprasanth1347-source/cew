import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const rawQuery = searchParams.get("q")?.trim() || "";

    if (!rawQuery || rawQuery.length < 2) {
      return successResponse({
        orders: [],
        wishlist: [],
        notifications: [],
      });
    }

    const cleanQuery = sanitizeInput(rawQuery, 50);

    const [orders, wishlistItems, notifications] = await Promise.all([
      // Search Orders
      prisma.order.findMany({
        where: {
          userId: user.id,
          OR: [
            { orderNumber: { contains: cleanQuery } },
            { items: { some: { productName: { contains: cleanQuery } } } },
          ],
        },
        include: {
          items: { take: 2 },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),

      // Search Wishlist
      prisma.wishlistItem.findMany({
        where: {
          wishlist: { userId: user.id },
          product: {
            OR: [
              { name: { contains: cleanQuery } },
              { shortDescription: { contains: cleanQuery } },
            ],
          },
        },
        include: {
          product: {
            include: {
              images: { orderBy: { sortOrder: "asc" }, take: 1 },
            },
          },
        },
        take: 5,
      }),

      // Search Notifications
      prisma.notification.findMany({
        where: {
          userId: user.id,
          OR: [
            { title: { contains: cleanQuery } },
            { message: { contains: cleanQuery } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),
    ]);

    return successResponse({
      orders: orders.map((o) => ({
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        total: o.total,
        createdAt: o.createdAt,
        itemsCount: o.items.length,
      })),
      wishlist: wishlistItems.map((w) => ({
        id: w.id,
        productId: w.productId,
        name: w.product.name,
        slug: w.product.slug,
        price: w.product.price,
        imageUrl: w.product.images[0]?.imageUrl || w.product.images[0]?.url || "",
      })),
      notifications: notifications.map((n) => ({
        id: n.id,
        title: n.title,
        message: n.message,
        type: n.type,
        createdAt: n.createdAt,
      })),
    });
  } catch (err: unknown) {
    console.error("Dashboard search error:", err);
    return errorResponse("Search failed", 500);
  }
}
