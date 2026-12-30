"use client";

import React, { useCallback, useState, useEffect } from "react";
import {
  Truck,
  ExternalLink,
  Copy,
  Check,
  RefreshCw,
  Calendar,
  MapPin,
  Clock,
} from "lucide-react";
import { getStatusDisplayInfo, DELIVERY_TIMELINE_STEPS } from "@/lib/delivery/status-normalizer";
import { NormalizedShipmentStatus } from "@/lib/delivery/types";

interface Milestone {
  id?: string;
  status: string;
  rawStatus?: string;
  description: string;
  location?: string | null;
  timestamp: string | Date;
}

interface ShipmentData {
  shipmentId: string;
  orderNumber: string;
  courierName: string;
  provider: string;
  trackingNumber: string;
  awbNumber?: string;
  trackingUrl?: string;
  status: NormalizedShipmentStatus;
  subStatus?: string;
  estimatedDeliveryDate?: string | Date | null;
  shippedAt?: string | Date | null;
  deliveredAt?: string | Date | null;
  isManual?: boolean;
  timeline: Milestone[];
}

interface LiveShipmentTrackerProps {
  orderId: string;
  initialShipment?: ShipmentData | null;
  onStatusUpdate?: (newStatus: string) => void;
}

export default function LiveShipmentTracker({
  orderId,
  initialShipment = null,
  onStatusUpdate,
}: LiveShipmentTrackerProps) {
  const [shipment, setShipment] = useState<ShipmentData | null>(initialShipment);
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const fetchLiveTracking = useCallback(async (showLoading = false) => {
    if (showLoading) setLoading(true);
    try {
      const res = await fetch(`/api/orders/${orderId}/shipment`);
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data) {
          setShipment(json.data);
          if (onStatusUpdate && json.data.status) {
            onStatusUpdate(json.data.status);
          }
        }
      }
    } catch (err) {
      console.error("Live shipment fetch error:", err);
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [onStatusUpdate, orderId]);

  useEffect(() => {
    if (!initialShipment) {
      fetchLiveTracking(true);
    }
  }, [fetchLiveTracking, initialShipment]);

  // Periodic polling fallback for active in-transit shipments (every 60s)
  useEffect(() => {
    if (!shipment) return;
    const isTerminal = ["DELIVERED", "CANCELLED", "RTO_DELIVERED", "RETURNED"].includes(
      shipment.status
    );
    if (isTerminal) return;

    const interval = setInterval(() => {
      fetchLiveTracking(false);
    }, 60000);

    return () => clearInterval(interval);
  }, [fetchLiveTracking, shipment]);

  if (!shipment) {
    return (
      <div className="p-6 rounded-2xl bg-[#FAF9F6] border border-[#E7D6C1] flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs text-[#6B4633]">
          <Truck className="w-5 h-5 text-[#8C7B70]" />
          <span>Your order is being processed for dispatch at the SIDZIL atelier.</span>
        </div>
        <button
          onClick={() => fetchLiveTracking(true)}
          disabled={loading}
          className="text-xs font-mono font-bold text-[#35221A] hover:underline flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Check Dispatch Status
        </button>
      </div>
    );
  }

  const statusInfo = getStatusDisplayInfo(shipment.status);
  const awb = shipment.awbNumber || shipment.trackingNumber;

  const handleCopyAwb = () => {
    if (awb) {
      navigator.clipboard.writeText(awb);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  // Timeline step calculation
  const currentStepIndex = DELIVERY_TIMELINE_STEPS.indexOf(shipment.status);
  const effectiveStepIndex =
    currentStepIndex !== -1
      ? currentStepIndex
      : shipment.status === "DELIVERED"
      ? DELIVERY_TIMELINE_STEPS.length - 1
      : 3;

  return (
    <div className="space-y-6">
      {/* ── Top Live Status & Courier Summary Card ──────────────────── */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-white to-[#FAF9F6] border border-[#E7D6C1] shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="text-[10px] font-mono font-bold tracking-widest text-[#8C7B70] uppercase">
                COURIER PARTNER
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FAF1D6] text-[#7A5B0B] border border-[#E8D497]">
                {shipment.courierName}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-sm sm:text-base font-mono font-extrabold text-[#35221A]">
                AWB: {awb}
              </span>
              <button
                type="button"
                onClick={handleCopyAwb}
                className="p-1 rounded-md text-[#8C7B70] hover:text-[#35221A] hover:bg-black/5 transition"
                title="Copy AWB Tracking Number"
              >
                {copied ? (
                  <Check className="w-4 h-4 text-emerald-600" />
                ) : (
                  <Copy className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`px-3 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider border shadow-2xs ${statusInfo.badgeClass}`}
            >
              {statusInfo.label}
            </span>

            {shipment.trackingUrl && (
              <a
                href={shipment.trackingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold uppercase tracking-wider transition shadow-xs"
              >
                <span>Track on Courier Site</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}

            <button
              onClick={() => fetchLiveTracking(true)}
              disabled={loading}
              className="p-2 rounded-full border border-[#D3C4AC] bg-white text-[#4B2F23] hover:bg-[#FAF9F6] transition"
              title="Refresh Live Tracking Status"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </div>

        {/* Estimated Delivery & Status Description */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
          <div className="flex items-start gap-2.5">
            <Calendar className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
            <div>
              <span className="text-[#8C7B70] font-mono uppercase block text-[10px]">
                Estimated Delivery
              </span>
              <span className="font-bold text-[#35221A] font-serif text-sm">
                {shipment.estimatedDeliveryDate
                  ? new Date(shipment.estimatedDeliveryDate).toLocaleDateString("en-IN", {
                      weekday: "short",
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })
                  : "Within 3-5 business days"}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <Clock className="w-4 h-4 text-[#8C7B70] shrink-0 mt-0.5" />
            <div>
              <span className="text-[#8C7B70] font-mono uppercase block text-[10px]">
                Latest Status Note
              </span>
              <p className="text-[#4B2F23] leading-relaxed">
                {statusInfo.description}
              </p>
            </div>
          </div>
        </div>

        {/* ── Visual Step Progression Track ──────────────────────────── */}
        <div className="mt-8 pt-6 border-t border-[#E7D6C1]">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {DELIVERY_TIMELINE_STEPS.map((step, idx) => {
              const isPast = effectiveStepIndex > idx;
              const isCurrent = effectiveStepIndex === idx;

              return (
                <div key={step} className="flex flex-col items-center text-center p-2 rounded-xl bg-white border border-[#E7D6C1]/60">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-mono text-[10px] font-bold mb-1.5 transition-all ${
                      isPast
                        ? "bg-[#35221A] text-[#FAF9F6]"
                        : isCurrent
                        ? "bg-[#D4AF37] text-[#1A120B] ring-2 ring-[#FAF1D6] font-extrabold"
                        : "bg-[#FAF9F6] border border-[#D3C4AC] text-[#8C7B70]"
                    }`}
                  >
                    {isPast ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </div>
                  <span className="text-[10px] font-mono uppercase tracking-wider font-semibold text-[#35221A] leading-tight">
                    {step.replace(/_/g, " ")}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* ── Milestones Activity History ──────────────────────────────── */}
      {shipment.timeline && shipment.timeline.length > 0 && (
        <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs">
          <h4 className="text-xs font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4 flex items-center gap-2">
            <Truck className="w-4 h-4 text-[#D4AF37]" />
            <span>Transit Milestones & Scans</span>
          </h4>

          <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-[2px] before:bg-[#E7D6C1]">
            {shipment.timeline.map((event, idx) => (
              <div key={event.id || idx} className="relative">
                <span className="absolute -left-6 top-1 w-3 h-3 rounded-full bg-[#D4AF37] ring-4 ring-white" />
                <div className="text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-[#35221A] uppercase tracking-wider font-mono">
                      {event.status.replace(/_/g, " ")}
                    </span>
                    <span className="text-[10px] font-mono text-[#8C7B70]">
                      {new Date(event.timestamp).toLocaleString("en-IN", {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  <p className="text-[#4B2F23] mt-0.5 leading-relaxed">
                    {event.description}
                  </p>
                  {event.location && (
                    <span className="inline-flex items-center gap-1 text-[11px] text-[#8C7B70] mt-1 font-mono">
                      <MapPin className="w-3 h-3 text-[#D4AF37]" />
                      {event.location}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
