"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Package, ArrowRight, Eye, Clock } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function CustomerOrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders")
      .then((res) => res.json())
      .then((data) => {
        if (data.success) {
          setOrders(data.data.orders || []);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-6 border-b border-[#E7D6C1] mb-8 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
              ORDER HISTORY
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold font-serif text-[#35221A] uppercase mt-1">
              MY ORDERS & TRACKING
            </h1>
          </div>
          <Link
            href="/account"
            className="text-xs text-[#6B4633] hover:text-[#35221A] underline font-semibold"
          >
            ← Back to Account
          </Link>
        </div>

        {loading ? (
          <div className="py-20 text-center text-sm text-[#6B4633]">
            Retrieving your order records...
          </div>
        ) : orders.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-8 max-w-md mx-auto">
            <Package className="w-12 h-12 text-[#B89F87] mb-3 stroke-[1]" />
            <h2 className="text-lg font-bold font-serif text-[#35221A] uppercase tracking-wider mb-2">
              NO ORDERS YET
            </h2>
            <p className="text-xs text-[#6B4633] mb-6">
              When you purchase a SIDZIL piece, you will be able to track its journey here.
            </p>
            <Link
              href="/shop"
              className="px-6 py-2.5 bg-[#4B2F23] text-[#FFF9F1] rounded-full text-xs font-bold uppercase tracking-wider"
            >
              Start Shopping →
            </Link>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-6"
              >
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="text-base font-bold text-[#35221A] font-mono">
                      #{order.orderNumber}
                    </span>
                    <span
                      className={`text-[10px] font-bold tracking-widest uppercase px-2.5 py-0.5 rounded-full ${
                        order.status === "DELIVERED"
                          ? "bg-green-100 text-green-800"
                          : order.status === "CANCELLED"
                          ? "bg-red-100 text-red-800"
                          : "bg-[#E7D6C1] text-[#35221A]"
                      }`}
                    >
                      {order.status.replace(/_/g, " ")}
                    </span>
                  </div>

                  <p className="text-xs text-[#6B4633] mb-3">
                    Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" })}
                  </p>

                  <div className="text-xs text-[#4B2F23] space-y-1">
                    {order.items.map((i: any) => (
                      <p key={i.id}>
                        • <strong>{i.productName}</strong> ({i.variantInfo}) × {i.quantity}
                      </p>
                    ))}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-4 sm:pt-0 border-[#E7D6C1] gap-2">
                  <span className="text-lg font-extrabold text-[#35221A]">
                    ₹{order.total.toLocaleString("en-IN")}
                  </span>
                  <Link
                    href={`/account/orders/${order.id}`}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold uppercase tracking-wider rounded-full transition shadow"
                  >
                    <span>Track Order</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
