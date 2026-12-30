"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { RotateCcw, RefreshCw, ExternalLink, CheckCircle2, XCircle } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface ReturnRequestRow {
  id: string;
  orderId: string;
  reason: string;
  status: string;
  notes: string | null;
  requestedAt: string;
  order: {
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    total: number;
    status: string;
    paymentStatus: string;
    items: Array<{
      id: string;
      productName: string;
      variantInfo: string;
      unitPrice: number;
      quantity: number;
    }>;
  };
  items: Array<{
    id: string;
    orderItemId: string;
    quantity: number;
    reason: string | null;
  }>;
}

const STATUS_FILTERS = [
  "ALL",
  "REQUESTED",
  "APPROVED",
  "PICKUP",
  "RECEIVED",
  "REFUNDED",
  "REJECTED",
];

export default function AdminReturnsPage() {
  const { showToast } = useToast();
  const [returns, setReturns] = useState<ReturnRequestRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchReturns = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/returns");
      const json = await res.json();
      if (res.ok && json.success) {
        setReturns(json.data.returns || []);
      } else {
        showToast(json.message || "Failed to load return requests", "error");
      }
    } catch {
      showToast("Network error loading return requests", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchReturns();
  }, [fetchReturns]);

  const handleUpdateStatus = async (id: string, status: string, notes?: string) => {
    setUpdatingId(id);
    try {
      const res = await fetch("/api/admin/returns", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status, ...(notes !== undefined ? { notes } : {}) }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        showToast(`Return marked as ${status}`, "success");
        await fetchReturns();
      } else {
        showToast(json.message || "Failed to update return status", "error");
      }
    } catch {
      showToast("Network error updating return request", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  const filtered = returns.filter((r) => statusFilter === "ALL" || r.status === statusFilter);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">
            Return Requests &amp; Refunds
          </h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Review customer return requests, coordinate pickups, restock returned variants, and finalize refunds.
          </p>
        </div>

        <button
          onClick={fetchReturns}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#B89F87] bg-[#FAF9F6] text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        {STATUS_FILTERS.map((st) => (
          <button
            key={st}
            onClick={() => setStatusFilter(st)}
            className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-wider transition ${
              statusFilter === st
                ? "bg-[#4B2F23] text-[#FAF9F6]"
                : "bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23] hover:bg-[#E7D6C1]"
            }`}
          >
            {st}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#8C7B70]">Loading return requests...</div>
      ) : filtered.length === 0 ? (
        <div className="py-20 text-center bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl">
          <RotateCcw className="w-10 h-10 mx-auto text-[#B89F87] mb-3" />
          <h3 className="font-serif text-lg text-[#2B1B14]">No Return Requests</h3>
          <p className="text-xs text-[#6B4633] mt-1">
            Customer return submissions from order history appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((ret) => {
            const busy = updatingId === ret.id;
            return (
              <div
                key={ret.id}
                className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 shadow-xs space-y-4"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1]/70 pb-4">
                  <div>
                    <div className="flex items-center gap-3 flex-wrap">
                      <Link
                        href={`/admin/orders/${ret.orderId}`}
                        className="font-mono font-bold text-sm text-[#35221A] hover:underline inline-flex items-center gap-1"
                      >
                        Order #{ret.order.orderNumber}
                        <ExternalLink className="w-3.5 h-3.5 text-[#6B4633]" />
                      </Link>
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E7D6C1] text-[#35221A] text-[10px] font-bold uppercase">
                        {ret.status}
                      </span>
                      <span className="text-xs text-[#6B4633]">
                        Requested {new Date(ret.requestedAt).toLocaleDateString("en-IN")}
                      </span>
                    </div>
                    <p className="text-xs text-[#6B4633] mt-1">
                      {ret.order.customerName} ({ret.order.customerEmail} · {ret.order.customerPhone})
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <select
                      disabled={busy}
                      value={ret.status}
                      onChange={(e) => handleUpdateStatus(ret.id, e.target.value)}
                      className="px-3 py-2 rounded-xl border border-[#B89F87] bg-white text-xs font-bold text-[#35221A]"
                    >
                      {["REQUESTED", "APPROVED", "PICKUP", "RECEIVED", "REFUNDED", "REJECTED", "CANCELLED"].map(
                        (st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        )
                      )}
                    </select>

                    {ret.status === "REQUESTED" && (
                      <>
                        <button
                          disabled={busy}
                          onClick={() => handleUpdateStatus(ret.id, "APPROVED")}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-50"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Approve
                        </button>
                        <button
                          disabled={busy}
                          onClick={() => handleUpdateStatus(ret.id, "REJECTED")}
                          className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-red-700 text-white text-xs font-semibold hover:bg-red-800 disabled:opacity-50"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Reject
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div>
                    <p className="font-semibold text-[#2B1B14] mb-1">Return Reason</p>
                    <p className="text-[#4B2F23]">{ret.reason}</p>
                    {ret.notes && (
                      <p className="text-[#6B4633] mt-1 italic">Notes: {ret.notes}</p>
                    )}
                  </div>

                  <div>
                    <p className="font-semibold text-[#2B1B14] mb-1">Returned Items</p>
                    <ul className="space-y-1 text-[#4B2F23]">
                      {ret.items.map((item) => {
                        const matched = ret.order.items.find((oi) => oi.id === item.orderItemId);
                        return (
                          <li key={item.id}>
                            {matched ? `${matched.productName} (${matched.variantInfo})` : item.orderItemId} ×{" "}
                            <strong>{item.quantity}</strong>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
