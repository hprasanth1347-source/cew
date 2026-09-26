"use client";

import React, { useEffect, useState } from "react";
import {
  TrendingUp,
  DollarSign,
  ShoppingBag,
  Users,
  Package,
  ArrowUpRight,
  Calendar,
  RefreshCw,
  BarChart2,
  Sparkles,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface AnalyticsData {
  summary: {
    totalRevenue: number;
    totalOrders: number;
    totalCustomers: number;
    totalProducts: number;
    lowStockCount: number;
    avgOrderValue: number;
  };
  recentSales?: {
    date: string;
    amount: number;
    orderCount: number;
  }[];
  bestSellers?: {
    name: string;
    sku: string;
    salesCount: number;
    revenue: number;
  }[];
}

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/analytics", { cache: "no-store" });
      const json = await res.json();
      if (json.success && json.data) {
        const raw = json.data;
        setData({
          summary: raw.summary || raw.metrics || {
            totalRevenue: 0,
            totalOrders: 0,
            totalCustomers: 0,
            totalProducts: 0,
            lowStockCount: 0,
            avgOrderValue: 0,
          },
          recentSales: raw.recentSales || raw.dailyTrend?.map((d: any) => ({
            date: d.date,
            amount: d.revenue || 0,
            orderCount: d.orders || 0,
          })) || [],
          bestSellers: raw.bestSellers || [],
        });
      } else {
        showToast(json.message || "Failed to fetch analytics data", "error");
      }
    } catch {
      showToast("Failed to fetch analytics data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalytics();
  }, []);

  const summary = data?.summary || {
    totalRevenue: 0,
    totalOrders: 0,
    totalCustomers: 0,
    totalProducts: 0,
    lowStockCount: 0,
    avgOrderValue: 0,
  };

  const recentSales = data?.recentSales || [];
  const bestSellers = data?.bestSellers || [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Performance & Sales Analytics</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Real-time financial metrics, average basket size, customer lifetime dynamics, and inventory velocity.
          </p>
        </div>

        <button
          onClick={fetchAnalytics}
          className="flex items-center gap-2 self-start px-4 py-2 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Metrics
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-[#B89F87] flex flex-col items-center justify-center gap-3">
          <RefreshCw className="w-6 h-6 animate-spin text-[#6B4633]" />
          <span>Calculating store performance data...</span>
        </div>
      ) : (
        <>
          {/* Top KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Total Revenue */}
            <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B4633]">
                Total Gross Revenue
              </span>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-serif text-[#2B1B14]">
                  ₹{(summary.totalRevenue ?? 0).toLocaleString("en-IN")}
                </span>
                <span className="flex items-center text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <ArrowUpRight className="w-3 h-3 mr-0.5" /> LIVE
                </span>
              </div>
              <p className="text-xs text-[#B89F87] mt-2">Completed customer transactions</p>
            </div>

            {/* Total Orders */}
            <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B4633]">
                Total Orders Placed
              </span>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-serif text-[#2B1B14]">
                  {summary.totalOrders ?? 0}
                </span>
                <span className="flex items-center text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <ShoppingBag className="w-3 h-3 mr-1" /> Orders
                </span>
              </div>
              <p className="text-xs text-[#B89F87] mt-2">Recorded across store channels</p>
            </div>

            {/* Average Order Value */}
            <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B4633]">
                Average Order Value
              </span>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-serif text-[#2B1B14]">
                  ₹{Math.round(summary.avgOrderValue ?? 0).toLocaleString("en-IN")}
                </span>
                <span className="flex items-center text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <TrendingUp className="w-3 h-3 mr-1" /> AOV
                </span>
              </div>
              <p className="text-xs text-[#B89F87] mt-2">Mean spend per checkout</p>
            </div>

            {/* Active Customers */}
            <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 shadow-sm">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#6B4633]">
                Registered Customers
              </span>
              <div className="mt-3 flex items-baseline justify-between">
                <span className="text-2xl font-bold font-serif text-[#2B1B14]">
                  {summary.totalCustomers ?? 0}
                </span>
                <span className="flex items-center text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                  <Users className="w-3 h-3 mr-1" /> Accounts
                </span>
              </div>
              <p className="text-xs text-[#B89F87] mt-2">Registered buyer profiles</p>
            </div>
          </div>

          {/* Revenue Breakdown & Best Sellers */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Daily Revenue Breakdown */}
            <div className="lg:col-span-2 bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-6 shadow-sm">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="font-serif text-xl text-[#2B1B14] flex items-center gap-2">
                    <BarChart2 className="w-5 h-5 text-[#6B4633]" />
                    7-Day Sales Breakdown
                  </h3>
                  <p className="text-xs text-[#6B4633] mt-0.5">Daily volume and revenue trends</p>
                </div>
              </div>

              {recentSales.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C7B70]">
                  No sales recorded in the past 7 days.
                </div>
              ) : (
                <div className="space-y-4 pt-2">
                  {recentSales.map((item, idx) => {
                    const amounts = recentSales.map((s) => s.amount);
                    const maxAmt = Math.max(...amounts, 5000);
                    const pct = Math.min(100, Math.round((item.amount / maxAmt) * 100));

                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-[#4B2F23]">
                            {new Date(item.date).toLocaleDateString("en-IN", {
                              weekday: "short",
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                          <span className="font-mono text-[#6B4633]">
                            ₹{item.amount.toLocaleString("en-IN")} ({item.orderCount} {item.orderCount === 1 ? "order" : "orders"})
                          </span>
                        </div>
                        <div className="w-full bg-[#E7D6C1]/40 rounded-full h-3 overflow-hidden">
                          <div
                            className="bg-[#4B2F23] h-full rounded-full transition-all duration-700"
                            style={{ width: `${Math.max(item.amount > 0 ? 8 : 2, pct)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Top Performers */}
            <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-6 shadow-sm">
              <div>
                <h3 className="font-serif text-xl text-[#2B1B14] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#D4AF37]" />
                  Top Performers
                </h3>
                <p className="text-xs text-[#6B4633] mt-0.5">Highest grossing garment items</p>
              </div>

              {bestSellers.length === 0 ? (
                <div className="py-12 text-center text-xs text-[#8C7B70]">
                  No product sales recorded yet.
                </div>
              ) : (
                <div className="divide-y divide-[#E7D6C1]/60">
                  {bestSellers.map((prod, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between">
                      <div className="max-w-[170px] truncate">
                        <p className="font-semibold text-xs text-[#2B1B14] truncate">{prod.name}</p>
                        <p className="font-mono text-[10px] text-[#B89F87]">{prod.sku}</p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-xs text-[#4B2F23]">
                          ₹{prod.revenue.toLocaleString("en-IN")}
                        </p>
                        <p className="text-[10px] text-[#6B4633]">{prod.salesCount} sold</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
