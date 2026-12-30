"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Save, ShieldCheck } from "lucide-react";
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

interface StatusHistoryEntry {
  id: string;
  fromStatus: string;
  toStatus: string;
  reason: string | null;
  changedBy: string | null;
  createdAt: string | Date;
}

interface AdminOrderControlsProps {
  orderId: string;
  currentStatus: string;
  currentNotes: string | null;
  statusHistory: StatusHistoryEntry[];
}

export default function AdminOrderControls({
  orderId,
  currentStatus,
  currentNotes,
  statusHistory,
}: AdminOrderControlsProps) {
  const router = useRouter();
  const { success, error } = useToast();

  const [status, setStatus] = useState(currentStatus);
  const [notes, setNotes] = useState(currentNotes || "");
  const [saving, setSaving] = useState(false);

  const allowedNextStates = VALID_TRANSITIONS[currentStatus] || [];
  const selectableStatuses = [currentStatus, ...allowedNextStates];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: { status?: string; notes?: string } = { notes };
      if (status !== currentStatus) {
        payload.status = status;
      }

      const res = await fetch(`/api/admin/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (res.ok && json.success) {
        success(
          status !== currentStatus
            ? `Order status updated to ${status.replace(/_/g, " ")}`
            : "Order notes updated"
        );
        router.refresh();
      } else {
        error(json.message || "Failed to update order");
      }
    } catch {
      error("Network error updating order");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Status & Notes Control */}
      <form
        onSubmit={handleSave}
        className="lg:col-span-7 bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#6B4633]" />
            <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              ORDER STATUS &amp; ADMIN NOTES
            </h3>
          </div>
          <span className="text-[11px] font-mono text-[#6B4633]">
            Current: <strong>{currentStatus.replace(/_/g, " ")}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
              Next Legal Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-xs font-bold text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
            >
              {selectableStatuses.map((st) => (
                <option key={st} value={st}>
                  {st.replace(/_/g, " ")}
                  {st === currentStatus ? " (Current)" : ""}
                </option>
              ))}
            </select>
            {allowedNextStates.length === 0 && (
              <p className="text-[11px] text-[#8C7B70] mt-1">
                Terminal order status reached. You can still update internal notes.
              </p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
              Internal / System Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Add fulfillment remarks, refund reference, or customer notes..."
              className="w-full px-3.5 py-2 rounded-xl border border-[#E7D6C1] bg-white text-xs text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-semibold uppercase tracking-wider disabled:opacity-50 transition"
          >
            <Save className="w-3.5 h-3.5" />
            {saving ? "Saving..." : "Save Order Update"}
          </button>
        </div>
      </form>

      {/* Status History */}
      <div className="lg:col-span-5 bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm space-y-3">
        <div className="flex items-center gap-2 border-b border-[#E7D6C1] pb-3">
          <Clock className="w-4 h-4 text-[#6B4633]" />
          <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
            STATUS HISTORY
          </h3>
        </div>

        {statusHistory.length === 0 ? (
          <p className="text-xs text-[#8C7B70] py-4">
            No status transitions logged yet for this order.
          </p>
        ) : (
          <div className="space-y-3 max-h-48 overflow-y-auto pr-1">
            {statusHistory.map((h) => (
              <div
                key={h.id}
                className="flex items-start gap-2.5 text-xs border-b border-[#E7D6C1]/60 pb-2.5 last:border-b-0 last:pb-0"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-[#6B4633] shrink-0 mt-0.5" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-[#2B1B14]">
                    {h.fromStatus} → {h.toStatus}
                  </p>
                  {h.reason && <p className="text-[11px] text-[#6B4633]">{h.reason}</p>}
                  <p className="text-[10px] font-mono text-[#8C7B70] mt-0.5">
                    {h.changedBy || "SYSTEM"} ·{" "}
                    {new Date(h.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
