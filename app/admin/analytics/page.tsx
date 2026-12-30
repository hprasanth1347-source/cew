import React from "react";
import { prisma } from "@/lib/prisma";
import AnalyticsClient, {
  AnalyticsOrder,
  BestSellerProduct,
  CategoryStat,
} from "./AnalyticsClient";

export const dynamic = "force-dynamic";

export default async function AdminAnalyticsPage() {
  const [
    ordersRaw,
    totalCustomers,
    totalProducts,
    variants,
    categoriesRaw,
  ] = await Promise.all([
    prisma.order.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        items: true,
      },
    }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count(),
    prisma.productVariant.findMany({
      select: { stock: true, price: true },
    }),
    prisma.category.findMany({
      include: {
        products: {
          select: {
            id: true,
            name: true,
            variants: { select: { id: true } },
          },
        },
      },
    }),
  ]);

  // Format orders for client
  const orders: AnalyticsOrder[] = ordersRaw.map((o) => ({
    id: o.id,
    orderNumber: o.orderNumber,
    total: o.total,
    subtotal: o.subtotal,
    discount: o.discount,
    status: o.status,
    customerName: o.customerName || "Customer",
    customerEmail: o.customerEmail || "N/A",
    createdAt: o.createdAt.toISOString(),
    itemsCount: o.items.reduce((sum, item) => sum + item.quantity, 0),
    items: o.items.map((i) => ({
      id: i.id,
      productName: i.productName,
      variantInfo: i.variantInfo,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      totalPrice: i.totalPrice,
    })),
  }));

  // Format warehouse inventory metrics
  let totalUnits = 0;
  let totalValuation = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;

  variants.forEach((v) => {
    totalUnits += v.stock;
    totalValuation += v.stock * v.price;
    if (v.stock === 0) outOfStockCount++;
    else if (v.stock <= 10) lowStockCount++;
  });

  // Aggregate Best Sellers directly from orders
  const bestSellerMap: Record<string, { productName: string; quantity: number; revenue: number }> = {};
  ordersRaw.forEach((order) => {
    if (order.status === "CANCELLED" || order.status === "REFUNDED") return;
    order.items.forEach((item) => {
      if (!bestSellerMap[item.productName]) {
        bestSellerMap[item.productName] = {
          productName: item.productName,
          quantity: 0,
          revenue: 0,
        };
      }
      bestSellerMap[item.productName].quantity += item.quantity;
      bestSellerMap[item.productName].revenue += item.totalPrice;
    });
  });

  const sortedBestSellers = Object.values(bestSellerMap)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 6);

  // Format Best Sellers with product images & SKU
  const bestSellers: BestSellerProduct[] = await Promise.all(
    sortedBestSellers.map(async (item) => {
      const prod = await prisma.product.findFirst({
        where: { name: item.productName },
        select: {
          sku: true,
          images: { take: 1, select: { url: true } },
          category: { select: { name: true } },
        },
      });

      return {
        name: item.productName,
        sku: prod?.sku || "SDZ-GARMENT",
        imageUrl: prod?.images[0]?.url,
        categoryName: prod?.category?.name,
        quantitySold: item.quantity,
        revenue: item.revenue,
      };
    })
  );

  // Calculate Category Stats
  const categories: CategoryStat[] = categoriesRaw.map((cat) => {
    const productNames = new Set(cat.products.map((p) => p.name.toLowerCase()));
    let revenue = 0;
    let unitsSold = 0;

    ordersRaw.forEach((order) => {
      if (order.status === "CANCELLED" || order.status === "REFUNDED") return;
      order.items.forEach((item) => {
        if (productNames.has(item.productName.toLowerCase())) {
          revenue += item.totalPrice;
          unitsSold += item.quantity;
        }
      });
    });

    return {
      id: cat.id,
      name: cat.name,
      productsCount: cat.products.length,
      revenue,
      unitsSold,
    };
  });

  return (
    <AnalyticsClient
      initialOrders={orders}
      totalCustomers={totalCustomers}
      totalProducts={totalProducts}
      warehouseMetrics={{
        totalUnits,
        totalValuation,
        lowStockCount,
        outOfStockCount,
      }}
      bestSellers={bestSellers}
      categories={categories}
    />
  );
}
