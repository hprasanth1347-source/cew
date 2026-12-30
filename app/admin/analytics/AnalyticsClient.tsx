"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Users,
  BarChart2,
  Sparkles,
  Download,
  Truck,
  ExternalLink,
  ChevronRight,
  Layers,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

export interface AnalyticsOrder {
  id: string;
  orderNumber: string;
  total: number;
  subtotal: number;
  discount: number;
  status: string;
  customerName: string;
  customerEmail: string;
  createdAt: string;
  itemsCount: number;
  items: {
    id: string;
    productName: string;
    variantInfo: string;
    quantity: number;
    unitPrice: number;
    totalPrice: number;
  }[];
}

export interface BestSellerProduct {
  name: string;
  sku: string;
  imageUrl?: string;
  categoryName?: string;
  quantitySold: number;
  revenue: number;
}

export interface CategoryStat {
  id: string;
  name: string;
  productsCount: number;
  revenue: number;
  unitsSold: number;
}

export interface AnalyticsProps {
  initialOrders: AnalyticsOrder[];
  totalCustomers: number;
  totalProducts: number;
  warehouseMetrics: {
    totalUnits: number;
    totalValuation: number;
    lowStockCount: number;
    outOfStockCount: number;
  };
  bestSellers: BestSellerProduct[];
  categories: CategoryStat[];
}

type TimeRange = "7d" | "30d" | "90d" | "all";

export default function AnalyticsClient({
  initialOrders,
  totalCustomers,
  totalProducts,
  warehouseMetrics,
  bestSellers,
  categories,
}: AnalyticsProps) {
  const [timeRange, setTimeRange] = useState<TimeRange>("all");
  const { showToast } = useToast();

  // Filter orders by selected time range
  const filteredOrders = useMemo(() => {
    if (timeRange === "all") return initialOrders;

    const now = new Date().getTime();
    const days = timeRange === "7d" ? 7 : timeRange === "30d" ? 30 : 90;
    const cutoff = now - days * 24 * 60 * 60 * 1000;

    return initialOrders.filter((o) => new Date(o.createdAt).getTime() >= cutoff);
  }, [initialOrders, timeRange]);

  // Compute live metrics based on time range
  const metrics = useMemo(() => {
    const validOrders = filteredOrders.filter(
      (o) => o.status !== "CANCELLED" && o.status !== "REFUNDED"
    );

    const totalRevenue = validOrders.reduce((acc, o) => acc + o.total, 0);
    const totalOrdersCount = filteredOrders.length;
    const aov = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

    let totalItemsSold = 0;
    validOrders.forEach((o) => {
      totalItemsSold += o.itemsCount || 0;
    });

    const statusCounts: Record<string, number> = {
      PLACED: 0,
      CONFIRMED: 0,
      PACKED: 0,
      SHIPPED: 0,
      OUT_FOR_DELIVERY: 0,
      DELIVERED: 0,
      RETURN_REQUESTED: 0,
      REFUNDED: 0,
      CANCELLED: 0,
    };

    filteredOrders.forEach((o) => {
      const st = o.status.toUpperCase();
      statusCounts[st] = (statusCounts[st] || 0) + 1;
    });

    return {
      totalRevenue,
      totalOrdersCount,
      validOrdersCount: validOrders.length,
      aov,
      totalItemsSold,
      statusCounts,
    };
  }, [filteredOrders]);

  // Compute Daily Trend for the selected range
  const dailyTrend = useMemo(() => {
    const numDays = timeRange === "7d" ? 7 : timeRange === "30d" ? 14 : timeRange === "90d" ? 30 : 7;
    const now = new Date();
    const daysMap: Record<string, { date: string; revenue: number; orders: number; label: string }> = {};

    for (let i = numDays - 1; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const key = d.toISOString().split("T")[0];
      daysMap[key] = {
        date: key,
        revenue: 0,
        orders: 0,
        label: d.toLocaleDateString("en-IN", { month: "short", day: "numeric" }),
      };
    }

    filteredOrders.forEach((o) => {
      if (o.status === "CANCELLED" || o.status === "REFUNDED") return;
      const key = new Date(o.createdAt).toISOString().split("T")[0];
      if (daysMap[key]) {
        daysMap[key].revenue += o.total;
        daysMap[key].orders += 1;
      }
    });

    return Object.values(daysMap);
  }, [filteredOrders, timeRange]);

  const maxDailyRevenue = Math.max(...dailyTrend.map((d) => d.revenue), 1000);

  // CSV Export Function
  const exportAnalyticsCSV = () => {
    const rows = [
      ["Order Number", "Date", "Customer Name", "Customer Email", "Status", "Items Count", "Subtotal", "Discount", "Total (INR)"],
      ...filteredOrders.map((o) => [
        `"${o.orderNumber}"`,
        `"${new Date(o.createdAt).toLocaleString("en-IN")}"`,
        `"${o.customerName}"`,
        `"${o.customerEmail}"`,
        `"${o.status}"`,
        o.itemsCount,
        o.subtotal,
        o.discount,
        o.total,
      ]),
    ];

    const csvContent = "data:text/csv;charset=utf-8," + rows.map((r) => r.join(",")).join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csvContent);
    link.download = `SIDZIL_Store_Analytics_${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Analytics CSV report downloaded!", "success");
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">
              Store Analytics & Intelligence
            </h1>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-300">
              Live Database Active
            </span>
          </div>
          <p className="text-sm text-[#6B4633] mt-1.5">
            Real-time financial performance, order fulfillment metrics, inventory valuation, and garment velocity.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Time Range Pills */}
          <div className="flex items-center bg-[#FAF9F6] border border-[#E7D6C1] p-1 rounded-xl text-xs font-semibold text-[#6B4633]">
            <button
              onClick={() => setTimeRange("7d")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timeRange === "7d" ? "bg-[#4B2F23] text-white shadow-xs" : "hover:text-[#2B1B14]"
              }`}
            >
              7 Days
            </button>
            <button
              onClick={() => setTimeRange("30d")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timeRange === "30d" ? "bg-[#4B2F23] text-white shadow-xs" : "hover:text-[#2B1B14]"
              }`}
            >
              30 Days
            </button>
            <button
              onClick={() => setTimeRange("90d")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timeRange === "90d" ? "bg-[#4B2F23] text-white shadow-xs" : "hover:text-[#2B1B14]"
              }`}
            >
              90 Days
            </button>
            <button
              onClick={() => setTimeRange("all")}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                timeRange === "all" ? "bg-[#4B2F23] text-white shadow-xs" : "hover:text-[#2B1B14]"
              }`}
            >
              All Time
            </button>
          </div>

          {/* Export CSV */}
          <button
            onClick={exportAnalyticsCSV}
            className="flex items-center gap-2 px-4 py-2 bg-white border border-[#E7D6C1] rounded-xl text-xs font-semibold text-[#4B2F23] hover:bg-[#F7F0E6] transition-all shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export Report
          </button>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {/* Total Gross Sales */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-5 shadow-xs hover:border-[#B89F87] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C6D58]">
              Gross Revenue
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F1E5D5] flex items-center justify-center text-[#4B2F23]">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-[#2B1B14]">
              ₹{metrics.totalRevenue.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-[#8C6D58] block mt-1">
              from {metrics.validOrdersCount} completed / active orders
            </span>
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-5 shadow-xs hover:border-[#B89F87] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C6D58]">
              Total Orders Placed
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F1E5D5] flex items-center justify-center text-[#4B2F23]">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-[#2B1B14]">
              {metrics.totalOrdersCount}
            </span>
            <span className="text-xs text-[#8C6D58] block mt-1">
              {metrics.totalItemsSold} total garments sold
            </span>
          </div>
        </div>

        {/* Average Order Value (AOV) */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-5 shadow-xs hover:border-[#B89F87] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C6D58]">
              Average Order Value
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F1E5D5] flex items-center justify-center text-[#4B2F23]">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-[#2B1B14]">
              ₹{metrics.aov.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-[#8C6D58] block mt-1">
              average basket checkout spend
            </span>
          </div>
        </div>

        {/* Registered Buyers & Products */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-5 shadow-xs hover:border-[#B89F87] transition-all">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C6D58]">
              Store Catalog & Customers
            </span>
            <div className="w-9 h-9 rounded-xl bg-[#F1E5D5] flex items-center justify-center text-[#4B2F23]">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <span className="text-3xl font-serif font-bold text-[#2B1B14]">
              {totalCustomers}
            </span>
            <span className="text-xs text-[#8C6D58] block mt-1">
              registered customers · {totalProducts} active products
            </span>
          </div>
        </div>
      </div>

      {/* Warehouse Inventory Asset Valuation Strip */}
      <div className="bg-gradient-to-r from-[#2B1B14] to-[#4B2F23] text-white rounded-2xl p-6 shadow-md border border-[#D4AF37]/30 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#D4AF37] block mb-1">
            Physical Inventory Asset Valuation
          </span>
          <h3 className="text-2xl font-serif font-bold">
            ₹{warehouseMetrics.totalValuation.toLocaleString("en-IN")}
          </h3>
          <p className="text-xs text-[#E7D6C1] mt-1">
            Total warehouse inventory value across {warehouseMetrics.totalUnits} available units.
          </p>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="bg-white/10 px-4 py-2.5 rounded-xl border border-white/15">
            <span className="text-[#E7D6C1] block text-[11px]">Total Units</span>
            <strong className="text-base text-white">{warehouseMetrics.totalUnits}</strong>
          </div>

          <div className="bg-white/10 px-4 py-2.5 rounded-xl border border-white/15">
            <span className="text-amber-300 block text-[11px]">Low Stock (≤10)</span>
            <strong className="text-base text-amber-200">{warehouseMetrics.lowStockCount}</strong>
          </div>

          <div className="bg-white/10 px-4 py-2.5 rounded-xl border border-white/15">
            <span className="text-red-300 block text-[11px]">Depleted (0 Units)</span>
            <strong className="text-base text-red-200">{warehouseMetrics.outOfStockCount}</strong>
          </div>

          <Link
            href="/admin/inventory"
            className="px-4 py-2.5 bg-[#D4AF37] text-[#2B1B14] rounded-xl font-bold uppercase tracking-wider hover:bg-[#c49f2e] transition-colors flex items-center gap-1 shadow-xs"
          >
            Manage Stock
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Sales Trend Chart & Order Status Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Daily Sales Trend Chart */}
        <div className="lg:col-span-2 bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E7D6C1]/60 pb-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#2B1B14] flex items-center gap-2">
                <BarChart2 className="w-5 h-5 text-[#4B2F23]" />
                Daily Sales & Order Trajectory
              </h3>
              <p className="text-xs text-[#8C6D58]">Daily revenue volume in selected timeframe</p>
            </div>
            <span className="text-xs font-bold text-[#4B2F23] bg-[#F1E5D5] px-3 py-1 rounded-lg">
              {dailyTrend.length} Data Points
            </span>
          </div>

          {dailyTrend.every((d) => d.revenue === 0) ? (
            <div className="py-16 text-center text-xs text-[#8C6D58]">
              No sales recorded during this specific date window.
            </div>
          ) : (
            <div className="space-y-3 pt-2">
              {dailyTrend.map((day) => {
                const pct = Math.max(day.revenue > 0 ? 8 : 2, Math.round((day.revenue / maxDailyRevenue) * 100));

                return (
                  <div key={day.date} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#4B2F23]">{day.label}</span>
                      <span className="font-mono text-[#6B4633]">
                        ₹{day.revenue.toLocaleString("en-IN")}{" "}
                        <span className="text-[#8C6D58]">
                          ({day.orders} {day.orders === 1 ? "order" : "orders"})
                        </span>
                      </span>
                    </div>
                    <div className="w-full bg-[#E7D6C1]/40 rounded-full h-3 overflow-hidden">
                      <div
                        className="bg-[#4B2F23] h-full rounded-full transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Order Status Breakdown */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="border-b border-[#E7D6C1]/60 pb-3">
            <h3 className="font-serif text-lg font-bold text-[#2B1B14] flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#4B2F23]" />
              Fulfillment Pipeline
            </h3>
            <p className="text-xs text-[#8C6D58]">Order lifecycle distribution</p>
          </div>

          <div className="space-y-3 pt-1">
            {Object.entries(metrics.statusCounts).map(([status, count]) => {
              const total = metrics.totalOrdersCount || 1;
              const pct = Math.round((count / total) * 100);

              const colorClass =
                status === "DELIVERED"
                  ? "bg-emerald-600"
                  : status === "OUT_FOR_DELIVERY" || status === "SHIPPED"
                  ? "bg-indigo-600"
                  : status === "PLACED" || status === "CONFIRMED"
                  ? "bg-amber-600"
                  : "bg-red-600";

              return (
                <div key={status} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[#35221A] text-[11px] uppercase tracking-wider">
                      {status.replace(/_/g, " ")}
                    </span>
                    <span className="font-mono text-[#6B4633] text-xs">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full bg-[#E7D6C1]/40 rounded-full h-2 overflow-hidden">
                    <div
                      className={`${colorClass} h-full rounded-full transition-all duration-500`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-[#E7D6C1]/60">
            <Link
              href="/admin/orders"
              className="text-xs font-bold text-[#4B2F23] hover:underline flex items-center justify-between"
            >
              <span>View All Customer Orders &rarr;</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Top Performers & Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Best Selling Garments */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E7D6C1]/60 pb-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#2B1B14] flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                Top Performing Silhouettes
              </h3>
              <p className="text-xs text-[#8C6D58]">Highest sales velocity items</p>
            </div>
          </div>

          {bestSellers.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8C6D58]">
              No product sales recorded yet.
            </div>
          ) : (
            <div className="divide-y divide-[#E7D6C1]/60">
              {bestSellers.map((item, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-6 text-center font-serif font-bold text-sm text-[#8C6D58]">
                      #{idx + 1}
                    </span>
                    <div className="relative w-10 h-12 rounded-lg bg-[#E7D6C1]/40 overflow-hidden flex-shrink-0 border border-[#E7D6C1]">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="40px"
                          unoptimized={item.imageUrl.startsWith("data:") || item.imageUrl.startsWith("blob:")}
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#8C6D58]">
                          SIDZIL
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-semibold text-xs text-[#2B1B14]">{item.name}</p>
                      <p className="font-mono text-[11px] text-[#8C6D58]">{item.sku}</p>
                    </div>
                  </div>

                  <div className="text-right">
                    <span className="font-bold text-sm text-[#2B1B14]">
                      ₹{item.revenue.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[11px] text-[#8C6D58] block">{item.quantitySold} sold</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Category Distribution */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-[#E7D6C1]/60 pb-3">
            <div>
              <h3 className="font-serif text-lg font-bold text-[#2B1B14] flex items-center gap-2">
                <Layers className="w-5 h-5 text-[#4B2F23]" />
                Category Architecture
              </h3>
              <p className="text-xs text-[#8C6D58]">Catalog breakdown and category volume</p>
            </div>
          </div>

          {categories.length === 0 ? (
            <div className="py-12 text-center text-xs text-[#8C6D58]">
              No categories configured yet.
            </div>
          ) : (
            <div className="space-y-3 pt-1">
              {categories.map((cat) => (
                <div key={cat.id} className="p-3 bg-white border border-[#E7D6C1] rounded-xl flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold text-xs text-[#2B1B14]">{cat.name}</h4>
                    <span className="text-[11px] text-[#8C6D58]">
                      {cat.productsCount} products in collection
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="font-bold text-xs text-[#4B2F23]">
                      ₹{cat.revenue.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[10px] text-[#8C6D58] block">
                      {cat.unitsSold} units sold
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Live Recent Customer Orders Ledger */}
      <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl overflow-hidden shadow-xs">
        <div className="p-5 border-b border-[#E7D6C1] bg-[#F1E5D5]/60 flex items-center justify-between">
          <div>
            <h3 className="font-serif text-lg font-bold text-[#2B1B14]">
              Recent Order Transactions
            </h3>
            <p className="text-xs text-[#6B4633] mt-0.5">
              Live chronological feed of customer transactions
            </p>
          </div>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-[#4B2F23] hover:underline flex items-center gap-1"
          >
            All Orders ({initialOrders.length})
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1E5D5]/40 text-xs font-bold text-[#4B2F23] uppercase tracking-wider border-b border-[#E7D6C1]">
              <tr>
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Garment Items</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Total</th>
                <th className="py-3 px-4 text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7D6C1]/50 text-[#2B1B14]">
              {initialOrders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-xs text-[#8C6D58]">
                    No orders recorded in database yet.
                  </td>
                </tr>
              ) : (
                initialOrders.slice(0, 10).map((order) => (
                  <tr key={order.id} className="hover:bg-[#F7F0E6]/50 transition-colors">
                    <td className="py-3.5 px-4">
                      <Link
                        href={`/admin/orders/${order.id}`}
                        className="font-mono text-xs font-bold text-[#4B2F23] hover:underline"
                      >
                        {order.orderNumber}
                      </Link>
                    </td>

                    <td className="py-3.5 px-4">
                      <div>
                        <p className="font-semibold text-xs text-[#2B1B14]">{order.customerName}</p>
                        <p className="text-[11px] text-[#8C6D58]">{order.customerEmail}</p>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-xs text-[#4B2F23]">
                      <span className="font-semibold">{order.itemsCount} items: </span>
                      <span className="text-[#6B4633] truncate inline-block max-w-[180px] align-bottom">
                        {order.items.map((i) => i.productName).join(", ")}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          order.status === "DELIVERED"
                            ? "bg-emerald-100 text-emerald-800"
                            : order.status === "CANCELLED"
                            ? "bg-red-100 text-red-700"
                            : "bg-amber-100 text-amber-800"
                        }`}
                      >
                        {order.status.replace(/_/g, " ")}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 font-bold text-xs text-[#2B1B14]">
                      ₹{order.total.toLocaleString("en-IN")}
                    </td>

                    <td className="py-3.5 px-4 text-right text-xs text-[#8C6D58]">
                      {new Date(order.createdAt).toLocaleDateString("en-IN", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
