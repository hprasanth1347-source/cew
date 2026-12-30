"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Truck,
  ExternalLink,
  RefreshCw,
  Plus,
  ShieldCheck,
  XCircle,
  Copy,
  Check,
  AlertTriangle,
  Send,
  Edit,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { getStatusDisplayInfo } from "@/lib/delivery/status-normalizer";
import { NormalizedShipmentStatus } from "@/lib/delivery/types";

interface ShipmentEvent {
  id: string;
  status: string;
  normalizedStatus: string;
  description: string;
  location?: string | null;
  eventTimestamp: string | Date;
}

interface Shipment {
  id: string;
  orderId: string;
  provider: string;
  courierName?: string | null;
  carrier?: string | null;
  trackingNumber?: string | null;
  awbNumber?: string | null;
  trackingUrl?: string | null;
  status: string;
  subStatus?: string | null;
  estimatedDeliveryDate?: string | Date | null;
  isManual: boolean;
  isOverridden?: boolean;
  overrideReason?: string | null;
  events?: ShipmentEvent[];
}

interface AdminOrderShippingCardProps {
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  paymentStatus: string;
  shipments: Shipment[];
  onRefresh?: () => void;
}

export default function AdminOrderShippingCard({
  orderId,
  orderNumber,
  orderStatus,
  paymentStatus,
  shipments,
  onRefresh,
}: AdminOrderShippingCardProps) {
  const router = useRouter();
  const { success, error: toastError } = useToast();
  const refreshView = () => {
    if (onRefresh) {
      onRefresh();
    } else {
      router.refresh();
    }
  };

  const activeShipment: Shipment | null = shipments.length > 0 ? shipments[0] : null;

  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [isAutoModalOpen, setIsAutoModalOpen] = useState(false);
  const [isOverrideModalOpen, setIsOverrideModalOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [copied, setCopied] = useState(false);

  // Manual Form State
  const [manualCourier, setManualCourier] = useState("Delhivery");
  const [manualTracking, setManualTracking] = useState("");
  const [manualUrl, setManualUrl] = useState("");
  const [manualStatus, setManualStatus] = useState<NormalizedShipmentStatus>("PICKED_UP");
  const [manualDays, setManualDays] = useState(4);
  const manualNotes = "";

  // Auto Form State
  const [autoProvider, setAutoProvider] = useState("SHIPROCKET");
  const autoCourier = "";
  const [autoWeight, setAutoWeight] = useState(0.5);

  // Override Form State
  const [overrideStatus, setOverrideStatus] = useState<NormalizedShipmentStatus>("DELIVERED");
  const [overrideReason, setOverrideReason] = useState("");

  const handleCopyAwb = (awb: string) => {
    navigator.clipboard.writeText(awb);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCreateAutoShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/shipments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: autoProvider,
          courierName: autoCourier || undefined,
          weightKg: autoWeight,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        success("Automated shipment created with courier!");
        setIsAutoModalOpen(false);
        refreshView();
      } else {
        toastError(json.message || "Shipment creation rejected");
      }
    } catch {
      toastError("Network error creating shipment");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateManualShipment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTracking.trim()) {
      toastError("Please enter a tracking or AWB number");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/shipments/manual`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          courierName: manualCourier,
          trackingNumber: manualTracking.trim(),
          trackingUrl: manualUrl.trim() || undefined,
          status: manualStatus,
          estimatedDeliveryDays: manualDays,
          notes: manualNotes,
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        success("Manual tracking saved and attached to order!");
        setIsManualModalOpen(false);
        setManualTracking("");
        refreshView();
      } else {
        toastError(json.message || "Failed to save manual tracking");
      }
    } catch {
      toastError("Network error saving manual tracking");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSyncTracking = async (shipmentId: string) => {
    setIsSyncing(true);
    try {
      const res = await fetch(`/api/admin/shipments/${shipmentId}/sync`, {
        method: "POST",
      });
      const json = await res.json();
      if (res.ok && json.success) {
        success(`Tracking synchronized: ${json.data.status}`);
        refreshView();
      } else {
        toastError(json.message || "Courier sync failed");
      }
    } catch {
      toastError("Network error during courier sync");
    } finally {
      setIsSyncing(false);
    }
  };

  const handleCancelShipment = async (shipmentId: string) => {
    if (!window.confirm("Are you sure you want to cancel this shipment with the courier?")) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/shipments/${shipmentId}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Admin cancelled from Order Management" }),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        success("Shipment marked as cancelled");
        refreshView();
      } else {
        toastError(json.message || "Failed to cancel shipment");
      }
    } catch {
      toastError("Network error cancelling shipment");
    }
  };

  const handleOverrideStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeShipment) return;
    if (overrideReason.trim().length < 5) {
      toastError("Please enter an audit reason (min 5 characters)");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/admin/shipments/${activeShipment.id}/override`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: overrideStatus,
          reason: overrideReason.trim(),
        }),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        success(`Status overridden to ${overrideStatus}`);
        setIsOverrideModalOpen(false);
        setOverrideReason("");
        refreshView();
      } else {
        toastError(json.message || "Override rejected");
      }
    } catch {
      toastError("Network error performing override");
    } finally {
      setIsSubmitting(false);
    }
  };

  const isEligible = paymentStatus === "PAID" || orderStatus === "CONFIRMED";

  return (
    <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-4">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#FAF1D6] text-[#7A5B0B] border border-[#E8D497] flex items-center justify-center">
            <Truck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              SHIPPING & LOGISTICS FULFILLMENT
            </h3>
            <p className="text-[11px] text-[#8C7B70] font-mono">
              {shipments.length > 0
                ? `${shipments.length} shipment consignment(s) recorded`
                : "No active shipment consignment"}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setIsManualModalOpen(true)}
            className="px-3.5 py-1.5 rounded-full border border-[#D3C4AC] bg-white hover:bg-[#FAF9F6] text-xs font-mono font-bold tracking-wider uppercase text-[#35221A] transition shadow-2xs flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Manual AWB</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAutoModalOpen(true)}
            disabled={!isEligible}
            className="px-3.5 py-1.5 rounded-full bg-[#35221A] hover:bg-[#4B2F23] disabled:opacity-50 text-xs font-mono font-bold tracking-wider uppercase text-[#FAF9F6] transition shadow-xs flex items-center gap-1.5"
            title={!isEligible ? "Order must be Paid or Confirmed to generate carrier shipment" : "Generate courier shipment"}
          >
            <Send className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>Auto Create (API)</span>
          </button>
        </div>
      </div>

      {/* Active Shipment Display */}
      {activeShipment ? (
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-white border border-[#E7D6C1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[10px] font-mono font-bold text-[#8C7B70] uppercase">
                  CARRIER:
                </span>
                <span className="font-bold text-xs text-[#35221A]">
                  {activeShipment.courierName || activeShipment.carrier || "Courier"}
                </span>
                <span className="text-[10px] font-mono bg-stone-100 px-1.5 py-0.5 rounded text-stone-700">
                  {activeShipment.provider}
                </span>
                {activeShipment.isManual && (
                  <span className="text-[9px] font-mono bg-amber-100 text-amber-900 px-1.5 py-0.5 rounded font-bold">
                    MANUAL ENTRY
                  </span>
                )}
                {activeShipment.isOverridden && (
                  <span className="text-[9px] font-mono bg-purple-100 text-purple-900 px-1.5 py-0.5 rounded font-bold">
                    ADMIN OVERRIDDEN
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <span className="text-sm font-mono font-extrabold text-[#35221A]">
                  AWB: {activeShipment.awbNumber || activeShipment.trackingNumber}
                </span>
                <button
                  type="button"
                  onClick={() => handleCopyAwb(activeShipment.awbNumber || activeShipment.trackingNumber || "")}
                  className="p-1 text-[#8C7B70] hover:text-[#35221A] transition"
                  title="Copy AWB"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-2.5 py-1 rounded-full text-xs font-mono uppercase tracking-wider border ${getStatusDisplayInfo(activeShipment.status as NormalizedShipmentStatus).badgeClass}`}>
                {activeShipment.status.replace(/_/g, " ")}
              </span>

              {activeShipment.trackingUrl && (
                <a
                  href={activeShipment.trackingUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-2 rounded-full border border-[#D3C4AC] bg-white hover:bg-[#FAF9F6] text-[#35221A] transition shadow-2xs"
                  title="Open Courier Tracking Page"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={() => handleSyncTracking(activeShipment.id)}
                disabled={isSyncing}
                className="p-2 rounded-full border border-[#D3C4AC] bg-white hover:bg-[#FAF9F6] text-[#35221A] transition shadow-2xs"
                title="Sync Live Tracking"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? "animate-spin" : ""}`} />
              </button>

              <button
                type="button"
                onClick={() => setIsOverrideModalOpen(true)}
                className="p-2 rounded-full border border-purple-200 bg-purple-50 hover:bg-purple-100 text-purple-900 transition shadow-2xs"
                title="Manual Status Override"
              >
                <Edit className="w-3.5 h-3.5" />
              </button>

              {activeShipment.status !== "DELIVERED" && activeShipment.status !== "CANCELLED" && (
                <button
                  type="button"
                  onClick={() => handleCancelShipment(activeShipment.id)}
                  className="p-2 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-800 transition shadow-2xs"
                  title="Cancel Shipment"
                >
                  <XCircle className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Shipment Events Feed */}
          {activeShipment.events && activeShipment.events.length > 0 && (
            <div className="pt-2">
              <h5 className="text-[10px] font-mono uppercase tracking-widest text-[#8C7B70] font-bold mb-2">
                TRANSIT EVENT LOG ({activeShipment.events.length})
              </h5>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1 text-xs">
                {activeShipment.events.map((evt) => (
                  <div key={evt.id} className="p-2.5 rounded-lg bg-white border border-[#E7D6C1] flex justify-between items-start">
                    <div>
                      <div className="font-bold text-[#35221A] flex items-center gap-1.5 font-mono text-[11px]">
                        <span>{evt.normalizedStatus}</span>
                        {evt.location && <span className="text-[#8C7B70]">({evt.location})</span>}
                      </div>
                      <p className="text-[11px] text-[#4B2F23] mt-0.5">{evt.description}</p>
                    </div>
                    <span className="text-[10px] font-mono text-[#8C7B70] whitespace-nowrap ml-2">
                      {new Date(evt.eventTimestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="p-6 text-center text-xs text-[#8C7B70] bg-white rounded-xl border border-dashed border-[#D3C4AC]">
          <Truck className="w-8 h-8 text-[#B89F87] mx-auto mb-2 opacity-60" />
          <p className="font-bold text-[#35221A]">No tracking record attached to this order.</p>
          <p className="mt-1">
            Create an automated shipment via courier API or manually enter a tracking AWB number above.
          </p>
        </div>
      )}

      {/* ── Modal: Manual Tracking Entry (Method B) ─────────────────── */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-3">
              <h4 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
                <span>Enter Manual Tracking AWB</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsManualModalOpen(false)}
                className="text-[#8C7B70] hover:text-[#35221A]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateManualShipment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#35221A] uppercase mb-1">
                  Courier Partner *
                </label>
                <select
                  value={manualCourier}
                  onChange={(e) => setManualCourier(e.target.value)}
                  className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A] font-mono"
                >
                  <option value="Delhivery">Delhivery</option>
                  <option value="BlueDart">Blue Dart Express</option>
                  <option value="DTDC">DTDC Logistics</option>
                  <option value="Xpressbees">Xpressbees</option>
                  <option value="Shadowfax">Shadowfax</option>
                  <option value="Ecom Express">Ecom Express</option>
                  <option value="Ekart Logistics">Ekart Logistics</option>
                  <option value="India Post (Speed Post)">India Post (Speed Post)</option>
                  <option value="FedEx India">FedEx India</option>
                  <option value="DHL Express">DHL Express</option>
                  <option value="Other Courier">Other / Private Carrier</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#35221A] uppercase mb-1">
                  Tracking / AWB Number *
                </label>
                <input
                  type="text"
                  required
                  value={manualTracking}
                  onChange={(e) => setManualTracking(e.target.value)}
                  placeholder="e.g. 1423456789012"
                  className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A] font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-[#35221A] uppercase mb-1">
                  Custom Tracking URL (Optional)
                </label>
                <input
                  type="url"
                  value={manualUrl}
                  onChange={(e) => setManualUrl(e.target.value)}
                  placeholder="Auto-generated if left blank"
                  className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A]"
                />
                <span className="text-[10px] text-[#8C7B70] mt-0.5 block">
                  Leave blank to automatically use standard courier tracking link.
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-[#35221A] uppercase mb-1">
                    Initial Status
                  </label>
                  <select
                    value={manualStatus}
                    onChange={(e) => setManualStatus(e.target.value as NormalizedShipmentStatus)}
                    className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A] font-mono text-[11px]"
                  >
                    <option value="CONFIRMED">CONFIRMED</option>
                    <option value="PACKED">PACKED</option>
                    <option value="PICKED_UP">PICKED_UP</option>
                    <option value="IN_TRANSIT">IN_TRANSIT</option>
                    <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                    <option value="DELIVERED">DELIVERED</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-[#35221A] uppercase mb-1">
                    Est. Days
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="14"
                    value={manualDays}
                    onChange={(e) => setManualDays(parseInt(e.target.value, 10))}
                    className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A] font-mono"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E7D6C1]">
                <button
                  type="button"
                  onClick={() => setIsManualModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D3C4AC] text-xs font-mono font-bold text-[#4B2F23]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#35221A] text-white text-xs font-mono font-bold uppercase disabled:opacity-50"
                >
                  {isSubmitting ? "Saving..." : "Save Tracking"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Auto Create Shipment (Method A) ──────────────────── */}
      {isAutoModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-3">
              <h4 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A] flex items-center gap-2">
                <Truck className="w-4 h-4 text-[#D4AF37]" />
                <span>Automatic API Consignment Booking</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsAutoModalOpen(false)}
                className="text-[#8C7B70] hover:text-[#35221A]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateAutoShipment} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#35221A] uppercase mb-1">
                  Delivery Gateway Provider *
                </label>
                <select
                  value={autoProvider}
                  onChange={(e) => setAutoProvider(e.target.value)}
                  className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A] font-mono"
                >
                  <option value="SHIPROCKET">Shiprocket (Multi-Courier Aggregator)</option>
                  <option value="DELHIVERY">Delhivery Direct API</option>
                  <option value="MANUAL">Manual / Generic Provider</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#35221A] uppercase mb-1">
                  Estimated Parcel Weight (kg)
                </label>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="30"
                  value={autoWeight}
                  onChange={(e) => setAutoWeight(parseFloat(e.target.value))}
                  className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A] font-mono"
                />
              </div>

              <div className="p-3 bg-stone-100 rounded-lg text-[11px] text-[#6B4633] space-y-1">
                <p><strong>Order Number:</strong> #{orderNumber}</p>
                <p>Recipient, items, and address details will be sent securely to the provider gateway.</p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E7D6C1]">
                <button
                  type="button"
                  onClick={() => setIsAutoModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D3C4AC] text-xs font-mono font-bold text-[#4B2F23]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#35221A] text-white text-xs font-mono font-bold uppercase disabled:opacity-50"
                >
                  {isSubmitting ? "Generating AWB..." : "Book Shipment"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Manual Status Override ────────────────────────────── */}
      {isOverrideModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 max-w-md w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-3">
              <h4 className="text-sm font-bold font-serif uppercase tracking-wider text-purple-900 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-purple-700" />
                <span>Admin Status Override</span>
              </h4>
              <button
                type="button"
                onClick={() => setIsOverrideModalOpen(false)}
                className="text-[#8C7B70] hover:text-[#35221A]"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleOverrideStatus} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-[#35221A] uppercase mb-1">
                  Target Status *
                </label>
                <select
                  value={overrideStatus}
                  onChange={(e) => setOverrideStatus(e.target.value as NormalizedShipmentStatus)}
                  className="w-full bg-white border border-[#B89F87] rounded-lg px-3 py-2 text-[#35221A] font-mono"
                >
                  <option value="DELIVERED">DELIVERED</option>
                  <option value="OUT_FOR_DELIVERY">OUT_FOR_DELIVERY</option>
                  <option value="IN_TRANSIT">IN_TRANSIT</option>
                  <option value="PICKED_UP">PICKED_UP</option>
                  <option value="FAILED">FAILED</option>
                  <option value="RTO_DELIVERED">RTO_DELIVERED</option>
                  <option value="CANCELLED">CANCELLED</option>
                </select>
              </div>

              <div>
                <label className="block font-bold text-[#35221A] uppercase mb-1">
                  Audit Reason (Required for security) *
                </label>
                <textarea
                  required
                  rows={3}
                  value={overrideReason}
                  onChange={(e) => setOverrideReason(e.target.value)}
                  placeholder="e.g. Courier verified manual POD delivery over telephone."
                  className="w-full bg-white border border-[#B89F87] rounded-lg p-2.5 text-[#35221A]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#E7D6C1]">
                <button
                  type="button"
                  onClick={() => setIsOverrideModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[#D3C4AC] text-xs font-mono font-bold text-[#4B2F23]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-lg bg-purple-900 text-white text-xs font-mono font-bold uppercase disabled:opacity-50"
                >
                  {isSubmitting ? "Overriding..." : "Apply Override"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
