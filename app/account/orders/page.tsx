"use client";

import React, { useEffect, useState, useCallback } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Package, Search, X } from "lucide-react";
import OrderCard from "@/components/dashboard/OrderCard";
import EmptyState from "@/components/dashboard/EmptyState";
import { OrdersSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";
import Pagination from "@/components/dashboard/Pagination";

const FILTER_TABS = [
  { id: "ALL", label: "All Orders" },
  { id: "CONFIRMED", label: "Confirmed" },
  { id: "SHIPPED", label: "In Transit" },
  { id: "DELIVERED", label: "Delivered" },
  { id: "CANCELLED", label: "Cancelled" },
];

export default function CustomerOrdersPage() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const activeStatus = searchParams.get("status")?.toUpperCase() || "ALL";
  const [orders, setOrders] = useState<React.ComponentProps<typeof OrderCard>["order"][]>([]);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 6,
    totalPages: 1,
  });
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = useCallback(async (page = 1, status = activeStatus, searchParam = search) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "6",
      });
      if (status && status !== "ALL") params.set("status", status);
      if (searchParam) params.set("search", searchParam);

      const res = await fetch(`/api/me/orders?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load orders");
      const json = await res.json();
      if (json.success) {
        setOrders(json.data.orders);
        setPagination(json.data.pagination);
      } else {
        throw new Error(json.message || "Failed to fetch orders");
      }
    } catch (err: unknown) {
      console.error("Orders fetch error:", err);
      setError("Unable to load orders. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [activeStatus, search]);

  useEffect(() => {
    fetchOrders(1, activeStatus);
  }, [fetchOrders, activeStatus]);

  const handleTabChange = (status: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (status === "ALL") {
      params.delete("status");
    } else {
      params.set("status", status);
    }
    router.push(`/account/orders?${params.toString()}`);
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchOrders(1, activeStatus, search);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* ── Header ────────────────────────────────────────────── */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            PURCHASE ARCHIVE
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            MY ORDERS & TRACKING
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Track live dispatch statuses, view order item details, and manage return requests.
          </p>
        </div>

        {/* Search orders */}
        <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-64">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search order number or item..."
            className="w-full pl-9 pr-8 py-2 text-xs font-mono bg-white border border-[#D3C4AC] rounded-full text-[#35221A] placeholder-[#8C7B70] focus:outline-none focus:border-[#6B4633] shadow-xs"
          />
          <Search className="absolute left-3 top-2.5 w-3.5 h-3.5 text-[#8C7B70]" />
          {search && (
            <button
              type="button"
              onClick={() => {
                setSearch("");
                fetchOrders(1, activeStatus, "");
              }}
              className="absolute right-2.5 top-2.5 p-0.5 text-[#8C7B70] hover:text-[#35221A]"
              aria-label="Clear search"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </form>
      </div>

      {/* ── Status Tabs ────────────────────────────────────────── */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
        {FILTER_TABS.map((tab) => {
          const isSelected = activeStatus === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              className={`px-4 py-2 rounded-full text-xs font-mono font-bold uppercase tracking-wider whitespace-nowrap transition active:scale-95 ${
                isSelected
                  ? "bg-[#35221A] text-[#FAF9F6] shadow-sm"
                  : "bg-white border border-[#E7D6C1] text-[#6B4633] hover:border-[#35221A] hover:text-[#35221A]"
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* ── Orders Content ─────────────────────────────────────── */}
      {loading ? (
        <OrdersSkeleton />
      ) : error ? (
        <ErrorState message={error} onRetry={() => fetchOrders(pagination.page, activeStatus)} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6 stroke-[1.5]" />}
          title={search ? "No matching orders" : activeStatus === "ALL" ? "No orders yet" : `No ${activeStatus.toLowerCase()} orders`}
          description={
            search
              ? `No records found matching "${search}". Check for typos or try searching a different keyword.`
              : "When you acquire pieces from SIDZIL atelier, your full dispatch tracking and history will appear here."
          }
          actionText={search ? "Clear Search" : "Explore Collections"}
          actionHref={search ? undefined : "/shop"}
          onAction={
            search
              ? () => {
                  setSearch("");
                  fetchOrders(1, activeStatus, "");
                }
              : undefined
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(p) => fetchOrders(p, activeStatus)}
          />
        </div>
      )}
    </div>
  );
}
