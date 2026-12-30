import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CreditCard } from "lucide-react";
import { prisma } from "@/lib/prisma";
import AdminOrderShippingCard from "@/components/admin/AdminOrderShippingCard";
import AdminOrderControls from "@/components/admin/AdminOrderControls";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      items: true,
      payments: true,
      user: true,
      statusHistory: {
        orderBy: { createdAt: "desc" },
      },
      shipments: {
        include: {
          events: {
            orderBy: { eventTimestamp: "desc" },
          },
        },
      },
    },
  });

  if (!order) notFound();

  let shippingAddress: {
    addressLine1?: string;
    addressLine2?: string | null;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  } | null = null;
  try {
    shippingAddress = order.shippingAddress
      ? (JSON.parse(order.shippingAddress) as {
          addressLine1?: string;
          addressLine2?: string | null;
          city?: string;
          state?: string;
          postalCode?: string;
          country?: string;
        })
      : null;
  } catch {
    shippingAddress = null;
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <Link
        href="/admin/orders"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B4633] hover:text-[#35221A]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Orders
      </Link>

      {/* Header */}
      <div className="bg-[#35221A] text-[#FAF9F6] rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-widest text-[#E7D6C1] uppercase">
            ADMIN ORDER RECORD
          </span>
          <h1 className="text-2xl sm:text-3xl font-bold font-mono tracking-tight text-[#FAF9F6] mt-1">
            #{order.orderNumber}
          </h1>
          <p className="text-xs text-[#E7D6C1]/80 mt-1">
            Created: {new Date(order.createdAt).toLocaleString("en-IN")}
          </p>
        </div>

        <div className="flex flex-col sm:items-end">
          <span className="text-xs uppercase text-[#E7D6C1] font-semibold">Total Value</span>
          <span className="text-2xl font-extrabold text-[#FAF9F6]">
            ₹{order.total.toLocaleString("en-IN")}
          </span>
          <span className="text-xs bg-[#E7D6C1] text-[#35221A] font-bold px-2 py-0.5 rounded-full mt-1 uppercase">
            STATUS: {order.status.replace(/_/g, " ")}
          </span>
        </div>
      </div>

      {/* Order Status, Notes & Transition History */}
      <AdminOrderControls
        orderId={order.id}
        currentStatus={order.status}
        currentNotes={order.notes}
        statusHistory={order.statusHistory}
      />

      {/* Shipping & Delivery Fulfillment Console */}
      <AdminOrderShippingCard
        orderId={order.id}
        orderNumber={order.orderNumber}
        orderStatus={order.status}
        paymentStatus={order.paymentStatus}
        shipments={order.shipments}
      />

      <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
        {/* Items Table */}
        <div className="md:col-span-8 bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm">
          <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4">
            ORDER LINE ITEMS
          </h3>

          <div className="divide-y divide-[#E7D6C1]">
            {order.items.map((item) => (
              <div key={item.id} className="py-3.5 flex justify-between items-center text-xs sm:text-sm">
                <div>
                  <h4 className="font-bold text-[#35221A]">{item.productName}</h4>
                  <p className="text-xs text-[#6B4633] mt-0.5">{item.variantInfo}</p>
                  <p className="text-xs text-[#8C7B70] mt-0.5">Unit: ₹{item.unitPrice} × {item.quantity}</p>
                </div>
                <span className="font-bold text-[#35221A]">
                  ₹{item.totalPrice.toLocaleString("en-IN")}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 mt-4 border-t border-[#E7D6C1] space-y-1.5 text-xs text-[#4B2F23]">
            <div className="flex justify-between">
              <span>Subtotal</span>
              <span>₹{order.subtotal.toLocaleString("en-IN")}</span>
            </div>
            {order.discount > 0 && (
              <div className="flex justify-between text-green-800 font-semibold">
                <span>Discount Applied</span>
                <span>-₹{order.discount.toLocaleString("en-IN")}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span>Shipping Charge</span>
              <span>{order.shipping === 0 ? "FREE" : `₹${order.shipping}`}</span>
            </div>
            <div className="pt-2 border-t border-[#E7D6C1] flex justify-between text-sm font-extrabold text-[#35221A]">
              <span>Final Total</span>
              <span>₹{order.total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        </div>

        {/* Customer & Payment Info */}
        <div className="md:col-span-4 space-y-6">
          <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 text-xs text-[#4B2F23]">
            <h4 className="font-bold font-serif uppercase tracking-wider text-[#35221A] mb-3">
              CUSTOMER & DELIVERY
            </h4>
            <p className="font-bold text-[#35221A]">{order.customerName}</p>
            <p className="text-[#6B4633]">{order.customerEmail}</p>
            <p className="text-[#6B4633]">{order.customerPhone}</p>

            {shippingAddress && (
              <div className="mt-3 pt-3 border-t border-[#E7D6C1] text-xs space-y-0.5">
                <p>{shippingAddress.addressLine1}</p>
                {shippingAddress.addressLine2 && <p>{shippingAddress.addressLine2}</p>}
                <p>{shippingAddress.city}, {shippingAddress.state} - {shippingAddress.postalCode}</p>
                <p>{shippingAddress.country}</p>
              </div>
            )}
          </div>

          <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 text-xs text-[#4B2F23]">
            <div className="flex items-center gap-2 mb-3">
              <CreditCard className="w-4 h-4 text-[#6B4633]" />
              <h4 className="font-bold font-serif uppercase tracking-wider text-[#35221A]">
                PAYMENT DETAILS
              </h4>
            </div>

            {order.payments.length > 0 ? (
              order.payments.map((p) => (
                <div key={p.id} className="space-y-1">
                  <p><strong>Gateway:</strong> {p.gateway}</p>
                  <p><strong>Status:</strong> <span className="font-bold text-green-700">{p.status}</span></p>
                  {p.paymentId && <p className="font-mono text-[10px]">Payment ID: {p.paymentId}</p>}
                  {p.orderIdRef && <p className="font-mono text-[10px]">Gateway Ref: {p.orderIdRef}</p>}
                </div>
              ))
            ) : (
              <p>No payment recorded</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
