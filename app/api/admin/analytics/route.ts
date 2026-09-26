import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden: Admin access required", 403);

  try {
    const [
      totalOrders,
      totalCustomers,
      totalProducts,
      orders,
      lowStockVariants,
      recentOrders,
      bestSellerItems,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count(),
      prisma.order.findMany({
        select: { total: true, status: true, createdAt: true },
      }),
      prisma.productVariant.findMany({
        where: { stock: { lte: 10 } },
        include: { product: { select: { name: true, slug: true } } },
        take: 10,
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: { items: true },
      }),
      prisma.orderItem.groupBy({
        by: ["productName"],
        _sum: { quantity: true, totalPrice: true },
        orderBy: { _sum: { quantity: "desc" } },
        take: 5,
      }),
    ]);

    const totalRevenue = orders
      .filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED")
      .reduce((sum, o) => sum + o.total, 0);

    const averageOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

    // Daily revenue calculation for past 7 days
    const now = new Date();
    const last7Days: { date: string; revenue: number; orders: number }[] = [];

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split("T")[0];

      const dayOrders = orders.filter((o) => {
        const oDate = new Date(o.createdAt).toISOString().split("T")[0];
        return oDate === dateStr && o.status !== "CANCELLED";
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
      totalCustomers,
      totalProducts,
      lowStockCount: lowStockVariants.length,
      avgOrderValue: averageOrderValue,
    };

    const recentSales = last7Days.map((d) => ({
      date: d.date,
      amount: d.revenue,
      orderCount: d.orders,
    }));

    const formattedBestSellers = await Promise.all(
      bestSellerItems.map(async (item) => {
        const prod = await prisma.product.findFirst({
          where: { name: item.productName },
          select: { sku: true },
        });
        return {
          name: item.productName,
          sku: prod?.sku || "SDZ-ITEM",
          salesCount: item._sum.quantity || 0,
          revenue: item._sum.totalPrice || 0,
        };
      })
    );

    return successResponse({
      summary,
      metrics: summary,
      recentSales,
      dailyTrend: last7Days,
      bestSellers: formattedBestSellers,
      lowStockVariants,
      recentOrders,
    });
  } catch (err: any) {
    console.error("Admin analytics error:", err);
    return errorResponse("Failed to calculate analytics", 500);
  }
}
