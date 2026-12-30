"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Package } from "lucide-react";
import OrderStatusBadge from "./OrderStatusBadge";

interface OrderCardItem {
  id: string;
  productName: string;
  variantInfo: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  imageUrl?: string;
  productSlug?: string | null;
}

interface OrderCardProps {
  order: {
    id: string;
    orderNumber: string;
    createdAt: string;
    status: string;
    paymentStatus: string;
    total: number;
    items: OrderCardItem[];
    shipment?: {
      carrier?: string;
      trackingNumber?: string;
      status?: string;
    } | null;
  };
}

export default function OrderCard({ order }: OrderCardProps) {
  const formattedDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div className="p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] hover:border-[#B89F87] transition-all duration-300 shadow-sm flex flex-col justify-between gap-5">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#F1E5D5] pb-4">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] flex items-center justify-center text-[#6B4633]">
            <Package className="w-4 h-4" />
          </div>
          <div>
            <span className="text-sm font-bold font-mono text-[#35221A] tracking-wider block">
              #{order.orderNumber}
            </span>
            <span className="text-[11px] text-[#8C7B70] font-sans">
              Placed on {formattedDate}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <OrderStatusBadge status={order.status} />
        </div>
      </div>

      {/* Items Preview */}
      <div className="space-y-3">
        {order.items.map((item) => (
          <div key={item.id} className="flex items-center gap-3.5">
            <div className="relative w-12 h-14 rounded-lg bg-[#FAF9F6] border border-[#E7D6C1] overflow-hidden shrink-0">
              {item.imageUrl ? (
                <Image
                  src={item.imageUrl}
                  alt={item.productName}
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#B89F87]">
                  <Package className="w-5 h-5 stroke-[1]" />
                </div>
              )}
            </div>

            <div className="flex-1 min-w-0">
              <h4 className="text-xs sm:text-sm font-bold text-[#35221A] truncate">
                {item.productName}
              </h4>
              <p className="text-[11px] text-[#6B4633] truncate">
                {item.variantInfo}
              </p>
              <p className="text-[10px] text-[#8C7B70] font-mono mt-0.5">
                Qty: {item.quantity} × ₹{item.unitPrice.toLocaleString("en-IN")}
              </p>
            </div>

            <div className="text-xs sm:text-sm font-extrabold text-[#35221A] font-mono shrink-0">
              ₹{item.totalPrice.toLocaleString("en-IN")}
            </div>
          </div>
        ))}
      </div>

      {/* Footer / CTA */}
      <div className="pt-4 border-t border-[#F1E5D5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-baseline gap-2">
          <span className="text-xs text-[#8C7B70] uppercase font-mono tracking-wider">
            Total
          </span>
          <span className="text-lg font-black text-[#35221A] font-serif">
            ₹{order.total.toLocaleString("en-IN")}
          </span>
        </div>

        <Link
          href={`/account/orders/${order.id}`}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-full bg-[#FAF9F6] hover:bg-[#35221A] text-[#35221A] hover:text-[#FAF9F6] border border-[#D3C4AC] hover:border-[#35221A] text-xs font-mono font-bold tracking-wider uppercase transition-all duration-200 active:scale-95"
        >
          <span>Track Order</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>
    </div>
  );
}
