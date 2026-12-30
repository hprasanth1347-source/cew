"use client";

import React from "react";

export type OrderStatusType =
  | "PLACED"
  | "CONFIRMED"
  | "PROCESSING"
  | "PACKED"
  | "SHIPPED"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURN_REQUESTED"
  | "REFUNDED"
  | string;

interface OrderStatusBadgeProps {
  status: OrderStatusType;
  className?: string;
}

export default function OrderStatusBadge({ status, className = "" }: OrderStatusBadgeProps) {
  const norm = status?.toUpperCase() || "PLACED";

  let styles = "bg-[#EFE5D8] text-[#4B2F23] border-[#D3C4AC]";
  const label = norm.replace(/_/g, " ");

  switch (norm) {
    case "DELIVERED":
      styles = "bg-[#EAF3EA] text-[#1E562A] border-[#BDDEC0]";
      break;
    case "SHIPPED":
    case "OUT_FOR_DELIVERY":
      styles = "bg-[#E9F0F8] text-[#1D4A77] border-[#C2D7EC]";
      break;
    case "CONFIRMED":
    case "PACKED":
    case "PROCESSING":
      styles = "bg-[#FAF1D6] text-[#7A5B0B] border-[#E8D497]";
      break;
    case "PLACED":
      styles = "bg-[#F7F0E6] text-[#6B4633] border-[#E7D6C1]";
      break;
    case "CANCELLED":
      styles = "bg-[#FBEBEB] text-[#991B1B] border-[#F2C4C4]";
      break;
    case "RETURN_REQUESTED":
    case "REFUNDED":
      styles = "bg-[#F3EBF9] text-[#5B2188] border-[#DFCAF1]";
      break;
  }

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase border ${styles} ${className}`}
    >
      <span className="w-1.5 h-1.5 rounded-full mr-1.5 bg-current opacity-70" />
      {label}
    </span>
  );
}
