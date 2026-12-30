"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, Eye, RefreshCw } from "lucide-react";
import { useToast } from "@/context/ToastContext";

const VALID_TRANSITIONS: Record<string, string[]> = {
  PLACED: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PACKED", "CANCELLED"],
  PACKED: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["OUT_FOR_DELIVERY", "CANCELLED"],
  OUT_FOR_DELIVERY: ["DELIVERED", "CANCELLED"],
  DELIVERED: ["RETURN_REQUESTED", "REFUNDED"],
  RETURN_REQUESTED: ["REFUNDED", "DELIVERED"],
  CANCELLED: [],
  REFUNDED: [],
};

export interface AdminOrderItem {
  id: string;
  productName: string;
  variantInfo: string;
  quantity: number;
}

export interface AdminOrderRow {
  id: string;
  orderNumber: string;
  createdAt: string | Date;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  total: number;
  status: string;
  items: AdminOrderItem[];
}

export default function AdminOrdersClient({ initialOrders }: { initialOrders: AdminOrderRow[] }) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [cleaningAbandoned, setCleaningAbandoned] = useState(false);
  const { success, error } = useToast();

  const statuses = [
    "ALL",
    "PLACED",
    "CONFIRMED",
    "PACKED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
    "RETURN_REQUESTED",
    "REFUNDED",
    "CANCELLED",
  ];

  const handleCleanupAbandoned = async () => {
    setCleaningAbandoned(true);
    try {
      const res = await fetch("/api/admin/orders/cleanup-abandoned", { method: "POST" });
      const json = await res.json();
      if (res.ok && json.success) {
        const count = json.data?.cancelledCount ?? 0;
        const units = json.data?.restockedUnits ?? 0;
        success(
          count > 0
            ? `Released ${units} units across ${count} expired Razorpay order(s).`
            : "No expired unpaid Razorpay orders found."
        );
        if (count > 0) {
          router.refresh();
        }
      } else {
        error(json.message || "Failed to clean up abandoned orders");
      }
    } catch {
      error("Network error cleaning up abandoned orders");
    } finally {
      setCleaningAbandoned(false);
    }
  };

  const filtered = orders.filter((o) => {
    const matchesSearch =
      o.orderNumber.toLowerCase().includes(search.toLowerCase()) ||
      o.customerName.toLowerCase().includes(search.toLowerCase()) ||
      o.customerEmail.toLowerCase().includes(search.toLowerCase()) ||
      o.customerPhone.includes(search);

    const matchesStatus = statusFilter === "ALL" || o.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleUpdateStatus = async (orderId: string, newStatus: string) => {
    try {
      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        setOrders(
          orders.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
        );
        success(`Order status updated to ${newStatus}`);
      } else {
        error(json.message || "Failed to update order status");
      }
    } catch {
      error("Network error");
    }
  };

  return (
    <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm space-y-6">
      {/* Controls */}
      <div className="flex flex-col lg:flex-row gap-4 justify-between items-stretch lg:items-center">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#8C7B70] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order #, customer, phone..."
              className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg pl-10 pr-3 py-2 text-xs text-[#35221A] focus:outline-none"
            />
          </div>

          <button
            type="button"
            onClick={handleCleanupAbandoned}
            disabled={cleaningAbandoned}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#B89F87] bg-[#F7F0E6] hover:bg-[#E7D6C1] text-[#35221A] text-[11px] font-bold uppercase tracking-wider disabled:opacity-50 transition whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${cleaningAbandoned ? "animate-spin" : ""}`} />
            <span>{cleaningAbandoned ? "Releasing..." : "Release Abandoned Stock"}</span>
          </button>
        </div>

        {/* Status Filter */}
        <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
          {statuses.map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`text-[11px] font-bold uppercase tracking-wider px-3 py-1.5 rounded-full transition whitespace-nowrap ${
                statusFilter === st
                  ? "bg-[#4B2F23] text-[#FAF9F6]"
                  : "bg-[#F7F0E6] text-[#4B2F23] hover:bg-[#E7D6C1]"
              }`}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#6B4633] text-[#35221A] font-bold">
              <th className="py-2.5 px-3">Order Number</th>
              <th className="py-2.5 px-3">Date</th>
              <th className="py-2.5 px-3">Customer</th>
              <th className="py-2.5 px-3">Items Summary</th>
              <th className="py-2.5 px-3">Total Amount</th>
              <th className="py-2.5 px-3">Update Status</th>
              <th className="py-2.5 px-3 text-right">Details</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7D6C1]">
            {filtered.map((order) => (
              <tr key={order.id} className="hover:bg-[#F7F0E6]">
                <td className="py-3 px-3 font-mono font-bold text-[#4B2F23]">
                  #{order.orderNumber}
                </td>
                <td className="py-3 px-3 text-[#6B4633]">
                  {new Date(order.createdAt).toLocaleDateString("en-IN", {
                    month: "short",
                    day: "numeric",
                  })}
                </td>
                <td className="py-3 px-3">
                  <strong className="text-[#35221A] block">{order.customerName}</strong>
                  <span className="text-[11px] text-[#6B4633]">{order.customerPhone}</span>
                </td>
                <td className="py-3 px-3 text-[#4B2F23]">
                  {order.items.map((i) => (
                    <div key={i.id} className="truncate max-w-xs">
                      {i.productName} ({i.variantInfo}) × {i.quantity}
                    </div>
                  ))}
                </td>
                <td className="py-3 px-3 font-bold text-[#35221A]">
                  ₹{order.total.toLocaleString("en-IN")}
                </td>
                <td className="py-3 px-3">
                  <select
                    value={order.status}
                    onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                    className="bg-[#F7F0E6] border border-[#E7D6C1] rounded px-2 py-1 text-[11px] font-bold text-[#35221A]"
                  >
                    <option value={order.status}>{order.status.replace(/_/g, " ")}</option>
                    {(VALID_TRANSITIONS[order.status] || []).map((nextStatus) => (
                      <option key={nextStatus} value={nextStatus}>
                        → {nextStatus.replace(/_/g, " ")}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="py-3 px-3 text-right">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="p-1.5 text-[#6B4633] hover:text-[#35221A] font-bold inline-flex items-center gap-1"
                  >
                    <Eye className="w-3.5 h-3.5" /> View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
