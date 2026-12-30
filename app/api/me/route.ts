import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const [profile, orderStats, wishlistCount, cart, notifications, recentOrders, recentWishlist] = await Promise.all([
      prisma.user.findUnique({
        where: { id: user.id },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          avatar: true,
          image: true,
          role: true,
          status: true,
          emailVerified: true,
          phoneVerified: true,
          mfaEnabled: true,
          createdAt: true,
          addresses: {
            orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
          },
        },
      }),

      // Aggregate order metrics in parallel
      prisma.order.groupBy({
        by: ["status"],
        where: { userId: user.id },
        _count: { _all: true },
      }),

      // Wishlist items count
      prisma.wishlistItem.count({
        where: { wishlist: { userId: user.id } },
      }),

      // Cart count
      prisma.cart.findUnique({
        where: { userId: user.id },
        include: {
          items: {
            select: { quantity: true },
          },
        },
      }),

      // Unread notifications count
      prisma.notification.count({
        where: { userId: user.id, isRead: false },
      }),

      // Recent 5 orders with items and payments
      prisma.order.findMany({
        where: { userId: user.id },
        include: {
          items: {
            take: 4,
          },
          payments: {
            select: {
              gateway: true,
              status: true,
              paymentId: true,
              createdAt: true,
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 5,
      }),

      // Recent 4 wishlist items
      prisma.wishlistItem.findMany({
        where: { wishlist: { userId: user.id } },
        include: {
          product: {
            include: {
              images: { orderBy: { sortOrder: "asc" }, take: 1 },
              variants: { select: { id: true, stock: true }, take: 1 },
            },
          },
        },
        orderBy: { createdAt: "desc" },
        take: 4,
      }),
    ]);

    if (!profile) {
      return errorResponse("User profile not found", 404);
    }

    let totalOrders = 0;
    let pendingOrders = 0;
    let deliveredOrders = 0;
    let cancelledOrders = 0;

    for (const group of orderStats) {
      const count = group._count._all;
      totalOrders += count;
      if (group.status === "DELIVERED") {
        deliveredOrders += count;
      } else if (group.status === "CANCELLED") {
        cancelledOrders += count;
      } else {
        pendingOrders += count;
      }
    }

    const cartCount = cart?.items.reduce((acc, item) => acc + item.quantity, 0) || 0;

    return successResponse({
      user: {
        ...profile,
        avatar: profile.avatar || profile.image || null,
      },
      stats: {
        totalOrders,
        pendingOrders,
        deliveredOrders,
        cancelledOrders,
        wishlistCount,
        cartCount,
        unreadNotificationsCount: notifications,
      },
      recentOrders,
      recentWishlist: recentWishlist.map((item) => ({
        id: item.id,
        productId: item.productId,
        name: item.product.name,
        slug: item.product.slug,
        price: item.product.price,
        compareAtPrice: item.product.compareAtPrice,
        imageUrl: item.product.images[0]?.imageUrl || item.product.images[0]?.url || "",
        inStock: (item.product.variants[0]?.stock || 0) > 0,
      })),
    });
  } catch (err: unknown) {
    console.error("Dashboard overview API error:", err);
    return errorResponse("Failed to load dashboard overview", 500);
  }
}
