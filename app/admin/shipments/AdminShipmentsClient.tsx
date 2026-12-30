"use client";

import React, { useCallback, useState, useEffect } from "react";
import Link from "next/link";
import {
  Truck,
  Search,
  RefreshCw,
  ExternalLink,
  Copy,
  Check,
  Package,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { getStatusDisplayInfo } from "@/lib/delivery/status-normalizer";
import { NormalizedShipmentStatus } from "@/lib/delivery/types";

interface ShipmentItem {
  id: string;
  orderId: string;
  provider: string;
  courierName: string | null;
  carrier: string;
  trackingNumber: string | null;
  awbNumber: string | null;
  trackingUrl: string | null;
  status: string;
  subStatus: string | null;
  estimatedDeliveryDate: string | null;
  isManual: boolean;
  createdAt: string;
  order: {
    id: string;
    orderNumber: string;
    customerName: string;
    customerEmail: string;
    total: number;
    status: string;
  };
  events: Array<{
    id: string;
    status: string;
    normalizedStatus: string;
    description: string;
    location: string | null;
    eventTimestamp: string;
  }>;
}

const STATUS_FILTERS = [
  { key: "ALL", label: "All Consignments" },
  { key: "CREATED", label: "Manifested / Created" },
  { key: "PACKED", label: "Packed / Ready" },
  { key: "PICKED_UP", label: "Picked Up" },
  { key: "IN_TRANSIT", label: "In Transit" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery" },
  { key: "DELIVERED", label: "Delivered" },
  { key: "RTO_INITIATED", label: "RTO / Returned" },
  { key: "FAILED", label: "Exceptions" },
];

export default function AdminShipmentsClient() {
  const { success, error: toastError } = useToast();

  const [shipments, setShipments] = useState<ShipmentItem[]>([]);
  const [metrics, setMetrics] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [copiedAwb, setCopiedAwb] = useState<string | null>(null);

  const [selectedStatus, setSelectedStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Detail Modal
  const [selectedShipment, setSelectedShipment] = useState<ShipmentItem | null>(null);

  const fetchShipments = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: "15",
      });
      if (selectedStatus !== "ALL") params.set("status", selectedStatus);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const res = await fetch(`/api/admin/shipments?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load shipments");
      const json = await res.json();
      if (json.success) {
        setShipments(json.data.shipments);
        setMetrics(json.data.metrics || {});
        setTotalPages(json.data.totalPages || 1);
        setTotalCount(json.data.total || 0);
      }
    } catch (err: unknown) {
      toastError(err instanceof Error ? err.message : "Error loading shipments");
    } finally {
      setLoading(false);
    }
  }, [page, searchQuery, selectedStatus, toastError]);

  useEffect(() => {
    fetchShipments();
  }, [fetchShipments]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    fetchShipments();
  };

  const handleSyncSingle = async (shipmentId: string) => {
    setSyncingId(shipmentId);
    try {
      const res = await fetch(`/api/admin/shipments/${shipmentId}/sync`, { method: "POST" });
      const json = await res.json();
      if (res.ok && json.success) {
        success(`Synced: ${json.data.status}`);
        fetchShipments();
      } else {
        toastError(json.message || "Sync failed");
      }
    } catch {
      toastError("Network error syncing tracking");
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAllActive = async () => {
    setSyncingAll(true);
    try {
      const res = await fetch(`/api/admin/shipments/sync-active?limit=50`, { method: "POST" });
      const json = await res.json();
      if (res.ok && json.success) {
        success(`Active sync complete: ${json.data.success} synced successfully`);
        fetchShipments();
      } else {
        toastError("Active sync failed");
      }
    } catch {
      toastError("Network error during active sync");
    } finally {
      setSyncingAll(false);
    }
  };

  const handleCopy = (awb: string) => {
    navigator.clipboard.writeText(awb);
    setCopiedAwb(awb);
    setTimeout(() => setCopiedAwb(null), 2000);
  };

  return (
    <div className="space-y-6">
      {/* ── Page Header ────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#35221A] uppercase tracking-wider">
            SHIPMENT & DISPATCH MANAGEMENT
          </h1>
          <p className="text-xs text-[#8C7B70] mt-1">
            Real-time multi-carrier logistics tracking, AWB assignments, and automated sync.
          </p>
        </div>

        <button
          onClick={handleSyncAllActive}
          disabled={syncingAll}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#35221A] hover:bg-[#4B2F23] disabled:opacity-50 text-[#FAF9F6] text-xs font-mono font-bold uppercase tracking-wider transition shadow-sm self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncingAll ? "animate-spin" : ""}`} />
          <span>{syncingAll ? "Syncing In-Transit..." : "Sync Active Shipments"}</span>
        </button>
      </div>

      {/* ── KPI Metrics Cards ────────────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-xl bg-white border border-[#E7D6C1] shadow-2xs">
          <div className="flex items-center justify-between text-[#8C7B70] text-[10px] font-mono uppercase font-bold">
            <span>Total Booked</span>
            <Package className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <p className="text-2xl font-extrabold text-[#35221A] mt-2 font-mono">
            {totalCount}
          </p>
          <span className="text-[10px] text-[#8C7B70]">All time consignments</span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#E7D6C1] shadow-2xs">
          <div className="flex items-center justify-between text-[#8C7B70] text-[10px] font-mono uppercase font-bold">
            <span>In Transit</span>
            <Truck className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-2xl font-extrabold text-sky-700 mt-2 font-mono">
            {(metrics["IN_TRANSIT"] || 0) + (metrics["PICKED_UP"] || 0)}
          </p>
          <span className="text-[10px] text-[#8C7B70]">Moving across network</span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#E7D6C1] shadow-2xs">
          <div className="flex items-center justify-between text-[#8C7B70] text-[10px] font-mono uppercase font-bold">
            <span>Out for Delivery</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="text-2xl font-extrabold text-amber-800 mt-2 font-mono">
            {metrics["OUT_FOR_DELIVERY"] || 0}
          </p>
          <span className="text-[10px] text-[#8C7B70]">Arriving with customer today</span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#E7D6C1] shadow-2xs">
          <div className="flex items-center justify-between text-[#8C7B70] text-[10px] font-mono uppercase font-bold">
            <span>Delivered</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-2xl font-extrabold text-emerald-800 mt-2 font-mono">
            {metrics["DELIVERED"] || 0}
          </p>
          <span className="text-[10px] text-[#8C7B70]">Completed handovers</span>
        </div>

        <div className="p-4 rounded-xl bg-white border border-[#E7D6C1] shadow-2xs">
          <div className="flex items-center justify-between text-[#8C7B70] text-[10px] font-mono uppercase font-bold">
            <span>RTO / Exceptions</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <p className="text-2xl font-extrabold text-rose-700 mt-2 font-mono">
            {(metrics["RTO_INITIATED"] || 0) + (metrics["FAILED"] || 0) + (metrics["RTO_DELIVERED"] || 0)}
          </p>
          <span className="text-[10px] text-[#8C7B70]">Requires attention</span>
        </div>
      </div>

      {/* ── Search & Filter Controls ─────────────────────────────────── */}
      <div className="p-4 rounded-2xl bg-white border border-[#E7D6C1] shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <form onSubmit={handleSearchSubmit} className="relative flex-1 w-full">
            <Search className="w-4 h-4 text-[#8C7B70] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by AWB, Order #SID-..., customer name, or phone..."
              className="w-full bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl pl-10 pr-4 py-2.5 text-xs text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#35221A]"
            />
          </form>

          <button
            type="button"
            onClick={fetchShipments}
            className="px-4 py-2.5 rounded-xl border border-[#D3C4AC] bg-[#FAF9F6] text-[#35221A] text-xs font-mono font-bold tracking-wider uppercase hover:bg-white transition flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Search</span>
          </button>
        </div>

        {/* Status Tab Filters */}
        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#E7D6C1]/60">
          {STATUS_FILTERS.map((f) => (
            <button
              key={f.key}
              onClick={() => {
                setSelectedStatus(f.key);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-mono uppercase tracking-wider transition ${
                selectedStatus === f.key
                  ? "bg-[#35221A] text-[#FAF9F6] font-bold shadow-xs"
                  : "bg-[#FAF9F6] text-[#4B2F23] hover:bg-[#EFE5D8] border border-[#E7D6C1]"
              }`}
            >
              {f.label}
              {f.key !== "ALL" && metrics[f.key] ? ` (${metrics[f.key]})` : ""}
            </button>
          ))}
        </div>
      </div>

      {/* ── Shipments Table ─────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-[#E7D6C1] overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF9F6] border-b border-[#E7D6C1] text-[#8C7B70] uppercase font-mono tracking-wider text-[10px]">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Courier Partner</th>
                <th className="py-3 px-4">AWB / Tracking Number</th>
                <th className="py-3 px-4">Live Status</th>
                <th className="py-3 px-4">Est. Delivery</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1E5D5]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#8C7B70]">
                    <RefreshCw className="w-5 h-5 text-[#B89F87] animate-spin mx-auto mb-2" />
                    <span>Loading shipment records...</span>
                  </td>
                </tr>
              ) : shipments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-xs text-[#8C7B70]">
                    <Truck className="w-8 h-8 text-[#B89F87] mx-auto mb-2 opacity-50" />
                    <span>No shipments found matching the selected filter criteria.</span>
                  </td>
                </tr>
              ) : (
                shipments.map((s) => {
                  const awb = s.awbNumber || s.trackingNumber || "—";
                  const statusInfo = getStatusDisplayInfo(s.status as NormalizedShipmentStatus);

                  return (
                    <tr key={s.id} className="hover:bg-[#FAF9F6]/80 transition">
                      <td className="py-3.5 px-4 font-mono font-bold text-[#35221A]">
                        <Link
                          href={`/admin/orders/${s.orderId}`}
                          className="hover:underline flex items-center gap-1 text-[#35221A]"
                        >
                          <span>#{s.order?.orderNumber || s.orderId.slice(-6)}</span>
                          <ExternalLink className="w-3 h-3 text-[#8C7B70]" />
                        </Link>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#35221A]">
                          {s.order?.customerName || "Customer"}
                        </div>
                        <div className="text-[11px] text-[#8C7B70] truncate max-w-[140px]">
                          {s.order?.customerEmail}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="font-bold text-[#35221A] flex items-center gap-1.5">
                          <span>{s.courierName || s.carrier}</span>
                          {s.isManual && (
                            <span className="text-[9px] font-mono bg-amber-100 text-amber-900 px-1 rounded font-bold">
                              MANUAL
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-[#8C7B70] uppercase">
                          Via {s.provider}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono">
                        <div className="flex items-center gap-1.5 font-bold text-[#35221A]">
                          <span>{awb}</span>
                          {awb !== "—" && (
                            <button
                              onClick={() => handleCopy(awb)}
                              className="p-1 text-[#8C7B70] hover:text-[#35221A]"
                              title="Copy AWB"
                            >
                              {copiedAwb === awb ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider border ${statusInfo.badgeClass}`}
                        >
                          {statusInfo.label}
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-[11px] text-[#4B2F23]">
                        {s.estimatedDeliveryDate
                          ? new Date(s.estimatedDeliveryDate).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                            })
                          : "3-5 business days"}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            onClick={() => handleSyncSingle(s.id)}
                            disabled={syncingId === s.id}
                            className="p-1.5 rounded-lg border border-[#D3C4AC] bg-white hover:bg-[#FAF9F6] text-[#35221A] transition shadow-2xs"
                            title="Force Sync Tracking"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${syncingId === s.id ? "animate-spin" : ""}`}
                            />
                          </button>

                          {s.trackingUrl && (
                            <a
                              href={s.trackingUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="p-1.5 rounded-lg border border-[#D3C4AC] bg-white hover:bg-[#FAF9F6] text-[#35221A] transition shadow-2xs"
                              title="Courier Public Tracking"
                            >
                              <ExternalLink className="w-3.5 h-3.5" />
                            </a>
                          )}

                          <button
                            onClick={() => setSelectedShipment(s)}
                            className="px-2.5 py-1 rounded-lg bg-[#FAF1D6] hover:bg-[#F5E6BF] text-[#7A5B0B] text-[10px] font-mono font-bold uppercase transition"
                          >
                            Timeline
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination ──────────────────────────────────────────────── */}
        {totalPages > 1 && (
          <div className="p-4 border-t border-[#E7D6C1] flex items-center justify-between text-xs text-[#8C7B70]">
            <div>
              Showing page <strong className="text-[#35221A]">{page}</strong> of{" "}
              <strong className="text-[#35221A]">{totalPages}</strong>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="px-3 py-1.5 rounded-lg border border-[#D3C4AC] disabled:opacity-40 hover:bg-[#FAF9F6]"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
                className="px-3 py-1.5 rounded-lg border border-[#D3C4AC] disabled:opacity-40 hover:bg-[#FAF9F6]"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Modal: Detailed Timeline Viewer ──────────────────────────── */}
      {selectedShipment && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-3">
              <div>
                <h4 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                  SHIPMENT EVENT TIMELINE
                </h4>
                <p className="text-[11px] font-mono text-[#8C7B70]">
                  AWB: {selectedShipment.awbNumber || selectedShipment.trackingNumber} (
                  {selectedShipment.courierName})
                </p>
              </div>
              <button
                onClick={() => setSelectedShipment(null)}
                className="text-[#8C7B70] hover:text-[#35221A]"
              >
                ✕
              </button>
            </div>

            <div className="max-h-72 overflow-y-auto space-y-3 pr-2 text-xs">
              {selectedShipment.events && selectedShipment.events.length > 0 ? (
                selectedShipment.events.map((evt, idx) => (
                  <div
                    key={evt.id || idx}
                    className="p-3 rounded-xl bg-white border border-[#E7D6C1] space-y-1"
                  >
                    <div className="flex justify-between items-center text-[10px] font-mono">
                      <span className="font-bold uppercase text-[#D4AF37]">
                        {evt.normalizedStatus}
                      </span>
                      <span className="text-[#8C7B70]">
                        {new Date(evt.eventTimestamp).toLocaleString("en-IN")}
                      </span>
                    </div>
                    <p className="text-[#35221A] font-medium leading-relaxed">
                      {evt.description}
                    </p>
                    {evt.location && (
                      <span className="text-[10px] font-mono text-[#8C7B70] block">
                        Location: {evt.location}
                      </span>
                    )}
                  </div>
                ))
              ) : (
                <p className="text-center py-6 text-xs text-[#8C7B70]">
                  No scan events recorded yet for this consignment.
                </p>
              )}
            </div>

            <div className="flex justify-between items-center pt-3 border-t border-[#E7D6C1]">
              <Link
                href={`/admin/orders/${selectedShipment.orderId}`}
                className="text-xs font-mono font-bold text-[#35221A] underline"
              >
                View Full Order #{selectedShipment.order?.orderNumber}
              </Link>
              <button
                onClick={() => setSelectedShipment(null)}
                className="px-4 py-2 rounded-lg bg-[#35221A] text-white text-xs font-mono font-bold uppercase"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
