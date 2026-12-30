import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { cacheRemember } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden: Admin access required", 403);

  try {
    // 60-second cache for analytics calculations to prevent heavy database strain
    const analyticsData = await cacheRemember("admin:analytics:summary:v1", 60, async () => {
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      sevenDaysAgo.setHours(0, 0, 0, 0);

      // 1. Parallel database aggregations (zero memory bloat)
      const [
        totalOrders,
        totalCustomers,
        totalProducts,
        revenueAgg,
        variantStockAgg,
        lowStockCount,
        outOfStockCount,
        recentOrders7d,
        recentOrders,
        topOrderItems,
        categoriesRaw,
      ] = await Promise.all([
        prisma.order.count(),
        prisma.user.count({ where: { role: "CUSTOMER" } }),
        prisma.product.count({ where: { isActive: true } }),
        prisma.order.aggregate({
          _sum: { total: true },
          _avg: { total: true },
          _count: { id: true },
          where: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
        }),
        prisma.productVariant.findMany({
          select: { stock: true, price: true },
        }),
        prisma.productVariant.count({
          where: { stock: { lte: 10, gt: 0 } },
        }),
        prisma.productVariant.count({
          where: { stock: 0 },
        }),
        prisma.order.findMany({
          where: {
            createdAt: { gte: sevenDaysAgo },
            status: { notIn: ["CANCELLED", "REFUNDED"] },
          },
          select: { total: true, createdAt: true },
        }),
        prisma.order.findMany({
          take: 8,
          orderBy: { createdAt: "desc" },
          include: { items: true },
        }),
        prisma.orderItem.findMany({
          take: 50,
          where: {
            order: { status: { notIn: ["CANCELLED", "REFUNDED"] } },
          },
          select: { productName: true, quantity: true, totalPrice: true },
        }),
        prisma.category.findMany({
          select: {
            id: true,
            name: true,
            _count: { select: { products: { where: { isActive: true } } } },
          },
        }),
      ]);

      const totalRevenue = revenueAgg._sum.total || 0;
      const validOrdersCount = revenueAgg._count.id || 0;
      const averageOrderValue = Math.round(revenueAgg._avg.total || 0);
      const totalUnits = variantStockAgg.reduce((sum, v) => sum + v.stock, 0);
      const totalValuation = variantStockAgg.reduce((sum, v) => sum + v.stock * v.price, 0);

      // 2. 7-Day Revenue Trend (computed only from past 7-day orders)
      const now = new Date();
      const last7Days: { date: string; revenue: number; orders: number }[] = [];

      for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        const dateStr = d.toISOString().split("T")[0];

        const dayOrders = recentOrders7d.filter((o) => {
          return new Date(o.createdAt).toISOString().split("T")[0] === dateStr;
        });

        const dayRev = dayOrders.reduce((acc, o) => acc + o.total, 0);
        last7Days.push({
          date: dateStr,
          revenue: dayRev,
          orders: dayOrders.length,
        });
      }

      const summary = {
        totalRevenue,
        totalOrders,
        validOrdersCount,
        totalCustomers,
        totalProducts,
        lowStockCount,
        outOfStockCount,
        totalWarehouseUnits: totalUnits,
        totalValuation,
        avgOrderValue: averageOrderValue,
      };

      // 3. Batched best-seller lookup (eliminates N+1 query loop)
      const bestSellerMap: Record<string, { productName: string; quantity: number; revenue: number }> = {};
      for (const it of topOrderItems) {
        if (!bestSellerMap[it.productName]) {
          bestSellerMap[it.productName] = { productName: it.productName, quantity: 0, revenue: 0 };
        }
        bestSellerMap[it.productName].quantity += it.quantity;
        bestSellerMap[it.productName].revenue += it.totalPrice;
      }

      const topItems = Object.values(bestSellerMap)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 6);

      const topNames = topItems.map((t) => t.productName);
      const matchingProducts = await prisma.product.findMany({
        where: { name: { in: topNames } },
        select: {
          name: true,
          sku: true,
          images: { take: 1, select: { url: true } },
          category: { select: { name: true } },
        },
      });

      const productMap = new Map(matchingProducts.map((p) => [p.name, p]));

      const formattedBestSellers = topItems.map((item) => {
        const prod = productMap.get(item.productName);
        return {
          name: item.productName,
          sku: prod?.sku || "SDZ-GARMENT",
          imageUrl: prod?.images[0]?.url,
          categoryName: prod?.category?.name,
          salesCount: item.quantity,
          revenue: item.revenue,
        };
      });

      return {
        summary,
        metrics: summary,
        recentSales: last7Days.map((d) => ({
          date: d.date,
          amount: d.revenue,
          orderCount: d.orders,
        })),
        dailyTrend: last7Days,
        bestSellers: formattedBestSellers,
        recentOrders,
        categories: categoriesRaw.map((c) => ({
          id: c.id,
          name: c.name,
          productsCount: c._count.products,
        })),
      };
    });

    return successResponse(analyticsData, 200, {
      "Cache-Control": "private, max-age=30, stale-while-revalidate=60",
    });
  } catch (err: unknown) {
    console.error("Admin analytics error:", err);
    return errorResponse("Failed to calculate analytics", 500);
  }
}
