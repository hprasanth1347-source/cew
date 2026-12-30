import React from "react";
import Link from "next/link";
import {
  DollarSign,
  ShoppingBag,
  Users,
  Package,
  AlertTriangle,
  TrendingUp,
  Plus,
} from "lucide-react";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [
    totalOrders,
    totalCustomers,
    totalProducts,
    orders,
    lowStockVariants,
    recentOrders,
    bestSellersRaw,
  ] = await Promise.all([
    prisma.order.count(),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.product.count(),
    prisma.order.findMany({ select: { total: true, status: true, createdAt: true } }),
    prisma.productVariant.findMany({
      where: { stock: { lte: 10 } },
      include: { product: true },
      take: 5,
    }),
    prisma.order.findMany({
      take: 6,
      orderBy: { createdAt: "desc" },
      include: { items: true },
    }),
    prisma.orderItem.findMany({
      include: { order: { select: { status: true } } },
    }),
  ]);

  // Aggregate best sellers safely in memory
  const bestSellerMap: Record<string, { productName: string; quantity: number; revenue: number }> = {};
  for (const it of bestSellersRaw) {
    if (it.order?.status === "CANCELLED" || it.order?.status === "REFUNDED") continue;
    if (!bestSellerMap[it.productName]) {
      bestSellerMap[it.productName] = { productName: it.productName, quantity: 0, revenue: 0 };
    }
    bestSellerMap[it.productName].quantity += it.quantity;
    bestSellerMap[it.productName].revenue += it.totalPrice;
  }
  const bestSellers = Object.values(bestSellerMap)
    .sort((a, b) => b.quantity - a.quantity)
    .slice(0, 4)
    .map((b) => ({
      productName: b.productName,
      _sum: { quantity: b.quantity, totalPrice: b.revenue },
    }));

  const totalRevenue = orders
    .filter((o) => o.status !== "CANCELLED" && o.status !== "REFUNDED")
    .reduce((sum, o) => sum + o.total, 0);

  const avgOrderValue = totalOrders > 0 ? Math.round(totalRevenue / totalOrders) : 0;

  return (
    <div className="space-y-8">
      {/* Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1
            className="text-2xl sm:text-3xl font-bold font-serif uppercase tracking-wider text-[#35221A]"
          >
            OVERVIEW & ANALYTICS
          </h1>
          <p className="text-xs text-[#6B4633] mt-0.5">
            Real-time performance metrics and store management
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin/products/new"
            className="px-4 py-2.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold uppercase tracking-wider rounded-lg transition shadow flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Add Product
          </Link>
          <Link
            href="/admin/orders"
            className="px-4 py-2.5 border border-[#B89F87] bg-[#FAF9F6] text-[#35221A] hover:bg-[#E7D6C1] text-xs font-bold uppercase tracking-wider rounded-lg transition"
          >
            Manage Orders
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Revenue */}
        <Link href="/admin/analytics" className="bg-[#FAF9F6] p-6 rounded-2xl border border-[#E7D6C1] shadow-sm hover:border-[#B89F87] transition block">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B4633]">
              TOTAL REVENUE
            </span>
            <div className="w-8 h-8 rounded-full bg-[#E7D6C1] flex items-center justify-center text-[#4B2F23]">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#35221A]">
            ₹{totalRevenue.toLocaleString("en-IN")}
          </div>
          <p className="text-[11px] text-green-700 font-semibold mt-1 flex items-center gap-1">
            <TrendingUp className="w-3 h-3" /> View analytics →
          </p>
        </Link>

        {/* Total Orders */}
        <Link href="/admin/orders" className="bg-[#FAF9F6] p-6 rounded-2xl border border-[#E7D6C1] shadow-sm hover:border-[#B89F87] transition block">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B4633]">
              TOTAL ORDERS
            </span>
            <div className="w-8 h-8 rounded-full bg-[#E7D6C1] flex items-center justify-center text-[#4B2F23]">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#35221A]">{totalOrders}</div>
          <p className="text-[11px] text-[#6B4633] mt-1 font-mono">
            Avg Order: ₹{avgOrderValue.toLocaleString("en-IN")}
          </p>
        </Link>

        {/* Total Customers */}
        <Link href="/admin/users" className="bg-[#FAF9F6] p-6 rounded-2xl border border-[#E7D6C1] shadow-sm hover:border-[#B89F87] transition block">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B4633]">
              REGISTERED CLIENTELE
            </span>
            <div className="w-8 h-8 rounded-full bg-[#E7D6C1] flex items-center justify-center text-[#4B2F23]">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#35221A]">{totalCustomers}</div>
          <p className="text-[11px] text-[#6B4633] mt-1">Manage accounts →</p>
        </Link>

        {/* Products & Inventory */}
        <Link href="/admin/products" className="bg-[#FAF9F6] p-6 rounded-2xl border border-[#E7D6C1] shadow-sm hover:border-[#B89F87] transition block">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[#6B4633]">
              PRODUCTS &amp; STOCK
            </span>
            <div className="w-8 h-8 rounded-full bg-[#E7D6C1] flex items-center justify-center text-[#4B2F23]">
              <Package className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-extrabold text-[#35221A]">{totalProducts}</div>
          <p className="text-[11px] text-amber-800 font-semibold mt-1">
            {lowStockVariants.length} variants need restocking
          </p>
        </Link>
      </div>

      {/* Quick Admin Route Links */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "Shipments", href: "/admin/shipments" },
          { label: "Returns & Refunds", href: "/admin/returns" },
          { label: "Collections", href: "/admin/collections" },
          { label: "Categories", href: "/admin/categories" },
          { label: "Coupons", href: "/admin/coupons" },
          { label: "Reviews", href: "/admin/reviews" },
          { label: "Inquiries & Newsletter", href: "/admin/messages" },
          { label: "Audit Logs", href: "/admin/audit" },
          { label: "Store Settings", href: "/admin/settings" },
          { label: "Security & 2FA", href: "/admin/security" },
        ].map((q) => (
          <Link
            key={q.href}
            href={q.href}
            className="px-3.5 py-1.5 rounded-full bg-[#FAF9F6] border border-[#E7D6C1] text-[11px] font-semibold text-[#4B2F23] hover:bg-[#4B2F23] hover:text-[#FAF9F6] transition"
          >
            {q.label}
          </Link>
        ))}
      </div>

      {/* Grid: Recent Orders & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Orders Table */}
        <div className="lg:col-span-8 bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm">
          <div className="flex items-center justify-between mb-6 pb-3 border-b border-[#E7D6C1]">
            <h2 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              RECENT CUSTOMER ORDERS
            </h2>
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-[#6B4633] hover:text-[#35221A] underline"
            >
              View All Orders →
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#6B4633] text-[#35221A] font-bold">
                  <th className="py-2.5 px-3">Order Number</th>
                  <th className="py-2.5 px-3">Customer</th>
                  <th className="py-2.5 px-3">Items</th>
                  <th className="py-2.5 px-3">Amount</th>
                  <th className="py-2.5 px-3">Status</th>
                  <th className="py-2.5 px-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7D6C1]">
                {recentOrders.map((o) => (
                  <tr key={o.id} className="hover:bg-[#F7F0E6]">
                    <td className="py-3 px-3 font-mono font-bold text-[#4B2F23]">
                      #{o.orderNumber}
                    </td>
                    <td className="py-3 px-3 font-medium text-[#2B1B14]">{o.customerName}</td>
                    <td className="py-3 px-3 text-[#6B4633]">{o.items.length} items</td>
                    <td className="py-3 px-3 font-bold text-[#35221A]">
                      ₹{o.total.toLocaleString("en-IN")}
                    </td>
                    <td className="py-3 px-3">
                      <span className="bg-[#E7D6C1] text-[#35221A] text-[10px] font-bold px-2 py-0.5 rounded-full uppercase">
                        {o.status.replace(/_/g, " ")}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      <Link
                        href={`/admin/orders/${o.id}`}
                        className="text-xs text-[#4B2F23] font-bold hover:underline"
                      >
                        Manage →
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Low Stock Alerts & Best Sellers */}
        <div className="lg:col-span-4 space-y-6">
          {/* Low Stock Widget */}
          <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-4 pb-2 border-b border-[#E7D6C1]">
              <AlertTriangle className="w-4 h-4 text-amber-700" />
              <h3 className="text-xs font-bold font-serif uppercase tracking-wider text-[#35221A]">
                LOW INVENTORY ALERTS
              </h3>
            </div>

            <div className="space-y-3">
              {lowStockVariants.length === 0 ? (
                <p className="text-xs text-green-700 font-medium">All variants comfortably stocked.</p>
              ) : (
                lowStockVariants.map((v) => (
                  <div
                    key={v.id}
                    className="p-2.5 rounded-lg bg-[#F7F0E6] flex items-center justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-[#35221A] line-clamp-1">{v.product.name}</p>
                      <p className="text-[10px] text-[#6B4633]">Size: {v.size} • Color: {v.color}</p>
                    </div>
                    <span className="font-mono font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded">
                      {v.stock} left
                    </span>
                  </div>
                ))
              )}
            </div>

            <Link
              href="/admin/inventory"
              className="mt-4 block text-center text-xs font-bold text-[#6B4633] hover:underline"
            >
              Open Inventory Manager →
            </Link>
          </div>

          {/* Best Sellers */}
          <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm">
            <h3 className="text-xs font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4 pb-2 border-b border-[#E7D6C1]">
              TOP DEMAND SILHOUETTES
            </h3>

            <div className="space-y-3">
              {bestSellers.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#2B1B14] line-clamp-1">
                    {idx + 1}. {item.productName}
                  </span>
                  <span className="font-bold text-[#6B4633] font-mono">
                    {item._sum.quantity} sold
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
