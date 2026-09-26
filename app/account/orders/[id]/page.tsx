import React from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { CheckCircle2, Circle, Clock, Truck, Package, ShieldCheck, MapPin, ArrowLeft } from "lucide-react";

export default async function OrderDetailPage({ params }: { params: { id: string } }) {
  const order = await prisma.order.findUnique({
    where: { id: params.id },
    include: {
      items: true,
      payments: true,
    },
  });

  if (!order) notFound();

  const timelineSteps = [
    { key: "PLACED", label: "Order Placed", desc: "Order details received by SIDZIL" },
    { key: "CONFIRMED", label: "Confirmed", desc: "Payment verified & inventory reserved" },
    { key: "PACKED", label: "Packed", desc: "Garments packaged with signature SIDZIL box" },
    { key: "SHIPPED", label: "Shipped", desc: "Dispatched with express courier partner" },
    { key: "OUT_FOR_DELIVERY", label: "Out for Delivery", desc: "Courier courier executive out for delivery" },
    { key: "DELIVERED", label: "Delivered", desc: "Successfully delivered to your doorstep" },
  ];

  const statusOrder = [
    "PLACED",
    "CONFIRMED",
    "PACKED",
    "SHIPPED",
    "OUT_FOR_DELIVERY",
    "DELIVERED",
  ];

  const currentStepIndex = statusOrder.indexOf(order.status);
  const isCancelled = order.status === "CANCELLED";

  let shippingAddress: any = null;
  try {
    shippingAddress = order.shippingAddress ? JSON.parse(order.shippingAddress) : null;
  } catch {
    shippingAddress = null;
  }

  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Navigation */}
        <Link
          href="/account/orders"
          className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B4633] hover:text-[#35221A] mb-6"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Orders
        </Link>

        {/* Order Header */}
        <div className="bg-[#35221A] text-[#FFF9F1] rounded-2xl p-6 sm:p-8 mb-8 shadow-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-[11px] font-mono tracking-widest text-[#E7D6C1] uppercase">
              ORDER CONFIRMATION & LIVE TRACKING
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold font-mono tracking-tight mt-1 text-[#FFF9F1]">
              #{order.orderNumber}
            </h1>
            <p className="text-xs text-[#E7D6C1]/80 mt-1">
              Placed on {new Date(order.createdAt).toLocaleDateString("en-IN", { month: "long", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })}
            </p>
          </div>

          <div className="flex flex-col sm:items-end">
            <span className="text-xs text-[#E7D6C1] uppercase font-semibold">Total Paid</span>
            <span className="text-2xl font-extrabold text-[#FFF9F1]">
              ₹{order.total.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-[#E7D6C1]/75 mt-0.5">
              Payment Gateway: {order.payments[0]?.gateway || "Online"}
            </span>
          </div>
        </div>

        {/* Animated Progress Timeline */}
        <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8 mb-8 shadow-sm">
          <h2 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A] mb-6">
            DELIVERY PROGRESS
          </h2>

          {isCancelled ? (
            <div className="p-4 rounded-xl bg-red-100 text-red-800 text-xs font-semibold">
              This order has been cancelled. If payment was deducted, refund is processed within 3–5 business days.
            </div>
          ) : (
            <div className="relative">
              {/* Progress Line */}
              <div className="hidden md:block absolute top-5 left-6 right-6 h-[2px] bg-[#E7D6C1] -z-0">
                <div
                  className="h-full bg-[#4B2F23] transition-all duration-700"
                  style={{
                    width: `${Math.min(100, Math.max(0, (currentStepIndex / (timelineSteps.length - 1)) * 100))}%`,
                  }}
                />
              </div>

              {/* Timeline Items */}
              <div className="grid grid-cols-1 md:grid-cols-6 gap-6 md:gap-2">
                {timelineSteps.map((step, idx) => {
                  const isCompleted = currentStepIndex >= idx;
                  const isCurrent = currentStepIndex === idx;

                  return (
                    <div key={step.key} className="flex md:flex-col items-start md:items-center text-left md:text-center gap-3 md:gap-2 z-10">
                      <div
                        className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-xs transition duration-300 ${
                          isCompleted
                            ? "bg-[#4B2F23] text-[#FFF9F1] shadow"
                            : "bg-[#E7D6C1] text-[#8C7B70]"
                        }`}
                      >
                        {isCompleted ? <CheckCircle2 className="w-5 h-5 text-[#E7D6C1]" /> : idx + 1}
                      </div>

                      <div>
                        <h4
                          className={`text-xs font-bold uppercase tracking-wider ${
                            isCurrent ? "text-[#35221A] font-extrabold" : isCompleted ? "text-[#4B2F23]" : "text-[#8C7B70]"
                          }`}
                        >
                          {step.label}
                        </h4>
                        <p className="text-[10px] text-[#6B4633] mt-0.5 line-clamp-2">
                          {step.desc}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Order Details & Delivery Summary */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Items */}
          <div className="md:col-span-8 bg-[#FFF9F1] rounded-2xl border border-[#E7D6C1] p-6">
            <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4">
              ORDER ITEMS ({order.items.length})
            </h3>

            <div className="divide-y divide-[#E7D6C1]">
              {order.items.map((item) => (
                <div key={item.id} className="py-4 flex justify-between items-center text-xs sm:text-sm">
                  <div>
                    <h4 className="font-bold text-[#35221A]">{item.productName}</h4>
                    <p className="text-xs text-[#6B4633] mt-0.5">{item.variantInfo}</p>
                    <p className="text-xs text-[#8C7B70] mt-0.5">Qty: {item.quantity}</p>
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
                  <span>Discount</span>
                  <span>-₹{order.discount.toLocaleString("en-IN")}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span>Shipping</span>
                <span>{order.shipping === 0 ? "FREE" : `₹${order.shipping}`}</span>
              </div>
              <div className="pt-2 border-t border-[#E7D6C1] flex justify-between text-sm font-extrabold text-[#35221A]">
                <span>Grand Total</span>
                <span>₹{order.total.toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>

          {/* Shipping Address & Help */}
          <div className="md:col-span-4 flex flex-col gap-6">
            <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 text-xs text-[#4B2F23]">
              <div className="flex items-center gap-2 mb-3">
                <MapPin className="w-4 h-4 text-[#6B4633]" />
                <h4 className="font-bold font-serif uppercase tracking-wider text-[#35221A]">
                  DELIVERY ADDRESS
                </h4>
              </div>
              <p className="font-bold text-[#35221A]">{order.customerName}</p>
              <p>{order.customerPhone}</p>
              {shippingAddress ? (
                <>
                  <p className="mt-1">{shippingAddress.addressLine1}</p>
                  {shippingAddress.addressLine2 && <p>{shippingAddress.addressLine2}</p>}
                  <p>{shippingAddress.city}, {shippingAddress.state} - {shippingAddress.postalCode}</p>
                  <p>{shippingAddress.country}</p>
                </>
              ) : (
                <p className="mt-1">Standard residential delivery address</p>
              )}
            </div>

            <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 text-xs text-[#6B4633]">
              <h4 className="font-bold font-serif uppercase tracking-wider text-[#35221A] mb-2">
                NEED ASSISTANCE?
              </h4>
              <p className="mb-4">
                Have questions regarding delivery schedule or need to modify your address?
              </p>
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] font-bold uppercase tracking-wider rounded-full transition flex items-center justify-center text-center text-[11px]"
              >
                Contact Stylist Support
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
