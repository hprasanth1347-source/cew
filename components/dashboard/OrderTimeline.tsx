"use client";

import React from "react";
import { Check, Clock, AlertCircle } from "lucide-react";

interface StatusHistoryItem {
  id: string;
  fromStatus: string;
  toStatus: string;
  reason?: string | null;
  createdAt: string;
}

interface OrderTimelineProps {
  currentStatus: string;
  history?: StatusHistoryItem[];
  isCancelled?: boolean;
}

const STEPS = [
  { key: "PLACED", label: "Order Placed", desc: "Order registered in system" },
  { key: "CONFIRMED", label: "Payment Confirmed", desc: "Order verified & reserved" },
  { key: "PACKED", label: "Packed", desc: "Signature atelier box packed" },
  { key: "SHIPPED", label: "Shipped", desc: "Handed to courier partner" },
  { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", desc: "Courier out in your area" },
  { key: "DELIVERED", label: "Delivered", desc: "Received at destination" },
];

export default function OrderTimeline({
  currentStatus,
  history = [],
  isCancelled = false,
}: OrderTimelineProps) {
  if (isCancelled) {
    return (
      <div className="p-5 rounded-2xl bg-[#FBEBEB] border border-[#F2C4C4] text-[#991B1B] flex items-center gap-3">
        <AlertCircle className="w-5 h-5 shrink-0" />
        <div>
          <h4 className="text-xs font-bold uppercase tracking-wider font-mono">
            Order Cancelled
          </h4>
          <p className="text-xs mt-0.5 text-[#7F1D1D]">
            This order has been cancelled. Any pre-paid amount has been initiated for refund.
          </p>
        </div>
      </div>
    );
  }

  const stepOrder = ["PLACED", "CONFIRMED", "PACKED", "SHIPPED", "OUT_FOR_DELIVERY", "DELIVERED"];
  const currentIndex = stepOrder.indexOf(currentStatus.toUpperCase());

  // Find timestamps from status history if present
  const getStepTime = (key: string) => {
    const entry = history.find((h) => h.toStatus?.toUpperCase() === key);
    if (!entry) return null;
    return new Date(entry.createdAt).toLocaleDateString("en-IN", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <div className="w-full">
      {/* Desktop Horizontal View */}
      <div className="hidden lg:block relative">
        {/* Continuous track bar */}
        <div className="absolute top-5 left-8 right-8 h-[2px] bg-[#E7D6C1] -z-0">
          <div
            className="h-full bg-[#4B2F23] transition-all duration-700 ease-out"
            style={{
              width: `${Math.max(
                0,
                Math.min(100, (currentIndex / (STEPS.length - 1)) * 100)
              )}%`,
            }}
          />
        </div>

        <div className="grid grid-cols-6 gap-2 relative z-10">
          {STEPS.map((step, idx) => {
            const isCompleted = currentIndex > idx;
            const isCurrent = currentIndex === idx;
            const stepTime = getStepTime(step.key);

            return (
              <div key={step.key} className="flex flex-col items-center text-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-mono text-xs font-bold transition-all duration-300 ${
                    isCompleted
                      ? "bg-[#35221A] text-[#FAF9F6] shadow-sm"
                      : isCurrent
                      ? "bg-[#D4AF37] text-[#35221A] ring-4 ring-[#FAF1D6] shadow"
                      : "bg-[#FFFFFF] border-2 border-[#D3C4AC] text-[#8C7B70]"
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4 stroke-[2.5]" />
                  ) : isCurrent ? (
                    <Clock className="w-4 h-4 animate-spin duration-1000" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </div>

                <h4
                  className={`text-xs uppercase tracking-wider font-mono font-bold mt-3 ${
                    isCurrent
                      ? "text-[#35221A]"
                      : isCompleted
                      ? "text-[#4B2F23]"
                      : "text-[#8C7B70]"
                  }`}
                >
                  {step.label}
                </h4>

                <p className="text-[10px] text-[#8C7B70] mt-0.5 max-w-[130px] line-clamp-2">
                  {step.desc}
                </p>

                {stepTime && (
                  <span className="text-[9.5px] font-mono text-[#6B4633] font-semibold mt-1">
                    {stepTime}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile / Tablet Vertical View */}
      <div className="lg:hidden space-y-6 relative pl-6 border-l-2 border-[#E7D6C1] ml-4">
        {STEPS.map((step, idx) => {
          const isCompleted = currentIndex > idx;
          const isCurrent = currentIndex === idx;
          const stepTime = getStepTime(step.key);

          return (
            <div key={step.key} className="relative flex items-start gap-4">
              {/* Circle Marker on track */}
              <div
                className={`absolute -left-[33px] w-6 h-6 rounded-full flex items-center justify-center font-mono text-[10px] font-bold ${
                  isCompleted
                    ? "bg-[#35221A] text-[#FAF9F6]"
                    : isCurrent
                    ? "bg-[#D4AF37] text-[#35221A] ring-2 ring-[#FAF1D6]"
                    : "bg-[#FFFFFF] border border-[#D3C4AC] text-[#8C7B70]"
                }`}
              >
                {isCompleted ? <Check className="w-3 h-3" /> : idx + 1}
              </div>

              <div>
                <h4
                  className={`text-xs uppercase tracking-wider font-mono font-bold ${
                    isCurrent
                      ? "text-[#35221A]"
                      : isCompleted
                      ? "text-[#4B2F23]"
                      : "text-[#8C7B70]"
                  }`}
                >
                  {step.label}
                </h4>
                <p className="text-[11px] text-[#6B4633] mt-0.5">{step.desc}</p>
                {stepTime && (
                  <span className="text-[10px] font-mono text-[#8C7B70] block mt-1">
                    {stepTime}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
