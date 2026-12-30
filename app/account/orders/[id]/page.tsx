"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { useParams } from "next/navigation";
import {
  ArrowLeft,
  Package,
  MapPin,
  CreditCard,
  Truck,
  RotateCcw,
  XCircle,
  HelpCircle,
} from "lucide-react";
import OrderStatusBadge from "@/components/dashboard/OrderStatusBadge";
import OrderTimeline from "@/components/dashboard/OrderTimeline";
import LiveShipmentTracker from "@/components/dashboard/LiveShipmentTracker";
import ConfirmationModal from "@/components/dashboard/ConfirmationModal";
import { Skeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";
import { useToast } from "@/context/ToastContext";

interface OrderDetailItem {
  id: string;
  orderItemId: string;
  productName: string;
  variantInfo: string;
  unitPrice: number;
  quantity: number;
  totalPrice: number;
  imageUrl?: string;
}

interface OrderDetailData {
  id: string;
  orderNumber: string;
  createdAt: string;
  status: string;
  paymentStatus: string;
  subtotal: number;
  discount: number;
  shipping: number;
  taxAmount: number;
  total: number;
  customerName: string;
  customerPhone: string;
  canCancel: boolean;
  canReturn: boolean;
  shippingAddress?: {
    addressLine1?: string;
    addressLine2?: string | null;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  } | null;
  payments: Array<{ gateway?: string; paymentId?: string | null }>;
  shipments: Array<{ id: string }>;
  statusHistory: React.ComponentProps<typeof OrderTimeline>["history"];
  items: OrderDetailItem[];
}

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const { success, error: toastError } = useToast();

  const [order, setOrder] = useState<OrderDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Cancellation modal state
  const [cancelModalOpen, setCancelModalOpen] = useState(false);
  const [cancelReason, setCancelReason] = useState("Changed mind / ordered by mistake");
  const [isCancelling, setIsCancelling] = useState(false);

  // Return request modal state
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnReason, setReturnReason] = useState("Size fit issue / too small");
  const [returnNotes, setReturnNotes] = useState("");
  const [selectedReturnItems, setSelectedReturnItems] = useState<string[]>([]);
  const [isSubmittingReturn, setIsSubmittingReturn] = useState(false);

  const fetchOrderDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`/api/me/orders/${params.id}`);
      if (!res.ok) throw new Error("Order not found or permission denied");
      const json = await res.json();
      if (json.success) {
        setOrder(json.data.order);
        if (json.data.order.items?.length > 0) {
          setSelectedReturnItems([json.data.order.items[0].orderItemId]);
        }
      } else {
        throw new Error(json.message || "Failed to load order");
      }
    } catch (err: unknown) {
      console.error("Order detail error:", err);
      setError("Unable to load order details. Please verify your order number.");
    } finally {
      setLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    if (params.id) {
      fetchOrderDetail();
    }
  }, [params.id, fetchOrderDetail]);

  const handleCancelOrder = async () => {
    if (!order) return;
    setIsCancelling(true);
    try {
      const res = await fetch(`/api/me/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Your order has been cancelled successfully.");
        setCancelModalOpen(false);
        fetchOrderDetail();
      } else {
        toastError(data.message || "Unable to cancel order.");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsCancelling(false);
    }
  };

  const handleReturnSubmit = async () => {
    if (!order) return;
    if (selectedReturnItems.length === 0) {
      toastError("Please select at least one item to return.");
      return;
    }

    setIsSubmittingReturn(true);
    try {
      const res = await fetch(`/api/me/orders/${order.id}/return`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          reason: returnReason,
          notes: returnNotes,
          items: selectedReturnItems.map((id) => ({
            orderItemId: id,
            quantity: 1,
            reason: returnReason,
          })),
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Return request submitted. Concierge will coordinate pickup.");
        setReturnModalOpen(false);
        fetchOrderDetail();
      } else {
        toastError(data.message || "Failed to submit return request.");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsSubmittingReturn(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full rounded-2xl" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Skeleton className="lg:col-span-8 h-80 rounded-2xl" />
          <Skeleton className="lg:col-span-4 h-80 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error || !order) {
    return <ErrorState message={error || undefined} onRetry={fetchOrderDetail} />;
  }

  const isCancelled = order.status === "CANCELLED";
  const formattedDate = new Date(order.createdAt).toLocaleDateString("en-IN", {
    month: "long",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* ── 1. Top Navigation Bar ──────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/account/orders"
            className="w-9 h-9 rounded-full bg-white border border-[#D3C4AC] text-[#4B2F23] hover:text-[#2B1B14] hover:bg-[#FAF9F6] flex items-center justify-center transition shadow-xs"
            aria-label="Back to orders list"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-black font-mono tracking-tight text-[#35221A]">
                #{order.orderNumber}
              </h2>
              <OrderStatusBadge status={order.status} />
            </div>
            <p className="text-xs text-[#8C7B70] font-sans mt-0.5">
              Placed on {formattedDate}
            </p>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {order.canCancel && (
            <button
              onClick={() => setCancelModalOpen(true)}
              className="px-4 py-2 rounded-full border border-[#F2C4C4] bg-[#FBEBEB] text-[#991B1B] hover:bg-[#F8D7D7] text-xs font-mono font-bold uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5"
            >
              <XCircle className="w-3.5 h-3.5" />
              <span>Cancel Order</span>
            </button>
          )}

          {order.canReturn && (
            <button
              onClick={() => setReturnModalOpen(true)}
              className="px-4 py-2 rounded-full border border-[#D3C4AC] bg-white text-[#35221A] hover:bg-[#FAF9F6] text-xs font-mono font-bold uppercase tracking-wider transition active:scale-95 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Request Return</span>
            </button>
          )}

          <Link
            href="/account/support"
            className="px-4 py-2 rounded-full border border-[#D3C4AC] bg-white text-[#6B4633] hover:text-[#35221A] text-xs font-mono font-semibold uppercase tracking-wider transition flex items-center gap-1.5"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Support</span>
          </Link>
        </div>
      </div>

      {/* ── 2. Order Live Status & Shipment Tracking ─────────────────── */}
      {order.shipments && order.shipments.length > 0 ? (
        <LiveShipmentTracker
          orderId={order.id}
          onStatusUpdate={() => fetchOrderDetail()}
        />
      ) : (
        <div className="p-6 sm:p-8 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#6B4633]" />
              <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                DISPATCH & DELIVERY PROGRESS
              </h3>
            </div>
          </div>

          <OrderTimeline
            currentStatus={order.status}
            history={order.statusHistory}
            isCancelled={isCancelled}
          />
        </div>
      )}

      {/* ── 3. Products & Financial Breakdown (Two Columns) ────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8">
        {/* Left Column: Items (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs">
            <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4">
              ORDER ITEMS ({order.items.length})
            </h3>

            <div className="divide-y divide-[#F1E5D5]">
              {order.items.map((item) => (
                <div key={item.id} className="py-4 flex items-center gap-4">
                  <div className="relative w-16 h-20 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] overflow-hidden shrink-0">
                    {item.imageUrl ? (
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        fill
                        sizes="64px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#B89F87]">
                        <Package className="w-6 h-6 stroke-[1]" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-[#35221A] truncate">
                      {item.productName}
                    </h4>
                    <p className="text-xs text-[#6B4633] mt-0.5">{item.variantInfo}</p>
                    <p className="text-[11px] text-[#8C7B70] font-mono mt-1">
                      Qty: {item.quantity} × ₹{item.unitPrice.toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="text-sm sm:text-base font-black text-[#35221A] font-mono">
                      ₹{item.totalPrice.toLocaleString("en-IN")}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {/* Price Calculations */}
            <div className="pt-5 mt-5 border-t border-[#E7D6C1] space-y-2 text-xs font-mono">
              <div className="flex justify-between text-[#6B4633]">
                <span>Subtotal</span>
                <span>₹{order.subtotal.toLocaleString("en-IN")}</span>
              </div>

              {order.discount > 0 && (
                <div className="flex justify-between text-[#1E562A] font-bold">
                  <span>Applied Discount</span>
                  <span>-₹{order.discount.toLocaleString("en-IN")}</span>
                </div>
              )}

              <div className="flex justify-between text-[#6B4633]">
                <span>Shipping</span>
                <span>{order.shipping === 0 ? "FREE (Atelier Standard)" : `₹${order.shipping}`}</span>
              </div>

              {order.taxAmount > 0 && (
                <div className="flex justify-between text-[#8C7B70]">
                  <span>Estimated Taxes (Included)</span>
                  <span>₹{order.taxAmount.toLocaleString("en-IN")}</span>
                </div>
              )}

              <div className="pt-3 border-t border-[#E7D6C1] flex justify-between items-baseline text-[#35221A]">
                <span className="text-sm font-bold uppercase font-sans">
                  Total Paid
                </span>
                <span className="text-xl sm:text-2xl font-black font-serif">
                  ₹{order.total.toLocaleString("en-IN")}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Address, Payment & Concierge (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          {/* Shipping Address */}
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <MapPin className="w-4 h-4 text-[#6B4633]" />
              <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                DELIVERY ADDRESS
              </h3>
            </div>

            <div className="text-xs text-[#4B2F23] font-sans leading-relaxed space-y-1">
              <p className="font-bold text-[#35221A] text-sm">{order.customerName}</p>
              <p className="font-mono text-[#6B4633]">{order.customerPhone}</p>
              {order.shippingAddress ? (
                <>
                  <p className="pt-1">{order.shippingAddress.addressLine1}</p>
                  {order.shippingAddress.addressLine2 && (
                    <p>{order.shippingAddress.addressLine2}</p>
                  )}
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.state} —{" "}
                    {order.shippingAddress.postalCode}
                  </p>
                  <p className="text-[#8C7B70]">{order.shippingAddress.country}</p>
                </>
              ) : (
                <p className="text-[#8C7B70]">Standard verified address</p>
              )}
            </div>
          </div>

          {/* Payment Method */}
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-3">
            <div className="flex items-center gap-2">
              <CreditCard className="w-4 h-4 text-[#6B4633]" />
              <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                PAYMENT INFORMATION
              </h3>
            </div>

            <div className="text-xs text-[#4B2F23] space-y-1.5 font-mono">
              <div className="flex justify-between">
                <span className="text-[#8C7B70]">Provider:</span>
                <span className="font-bold text-[#35221A]">
                  {order.payments[0]?.gateway || "Razorpay Secure"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#8C7B70]">Status:</span>
                <span className="font-bold text-[#1E562A] uppercase">
                  {order.paymentStatus}
                </span>
              </div>
              {order.payments[0]?.paymentId && (
                <div className="flex justify-between text-[11px]">
                  <span className="text-[#8C7B70]">Reference:</span>
                  <span className="text-[#4B2F23] truncate max-w-[130px]">
                    {order.payments[0].paymentId}
                  </span>
                </div>
              )}
            </div>

            <p className="text-[10px] text-[#8C7B70] pt-2 border-t border-[#F1E5D5] font-sans">
              Encrypted 256-bit SSL transaction verified by Razorpay.
            </p>
          </div>
        </div>
      </div>

      {/* ── Cancel Order Confirmation Modal ────────────────────────────── */}
      <ConfirmationModal
        isOpen={cancelModalOpen}
        onClose={() => setCancelModalOpen(false)}
        onConfirm={handleCancelOrder}
        title="Cancel This Order?"
        message="Are you sure you wish to cancel this order? Once cancelled, the reserved garment inventory will be released and any pre-paid amounts will be refunded to your original payment method within 3–5 business days."
        confirmText="Confirm Cancellation"
        cancelText="Keep Order"
        isDestructive={true}
        isLoading={isCancelling}
      >
        <div className="space-y-1 text-left">
          <label className="text-xs font-mono font-bold uppercase tracking-wider text-[#35221A] block">
            Reason for cancellation
          </label>
          <select
            value={cancelReason}
            onChange={(e) => setCancelReason(e.target.value)}
            className="w-full text-xs font-mono bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
          >
            <option value="Changed mind / ordered by mistake">Changed mind / ordered by mistake</option>
            <option value="Need to change sizing or color">Need to change sizing or color</option>
            <option value="Found alternative piece">Found alternative piece</option>
            <option value="Delivery time too long">Delivery time too long</option>
            <option value="Other">Other reason</option>
          </select>
        </div>
      </ConfirmationModal>

      {/* ── Return Request Modal ───────────────────────────────────────── */}
      <ConfirmationModal
        isOpen={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        onConfirm={handleReturnSubmit}
        title="Initiate Return Request"
        message="Select the garments you would like to return. Items must be in unwashed, original condition with all signature tags intact."
        confirmText="Submit Return"
        cancelText="Cancel"
        isLoading={isSubmittingReturn}
      >
        <div className="space-y-3 text-left">
          <div>
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-[#35221A] block mb-1">
              Select Item(s)
            </label>
            <div className="space-y-1.5 max-h-40 overflow-y-auto">
              {order.items.map((item) => (
                <label
                  key={item.id}
                  className="flex items-center gap-2 p-2 rounded-lg bg-white border border-[#E7D6C1] text-xs cursor-pointer hover:bg-[#FAF9F6]"
                >
                  <input
                    type="checkbox"
                    checked={selectedReturnItems.includes(item.orderItemId)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedReturnItems([...selectedReturnItems, item.orderItemId]);
                      } else {
                        setSelectedReturnItems(selectedReturnItems.filter((id) => id !== item.orderItemId));
                      }
                    }}
                    className="accent-[#35221A]"
                  />
                  <span className="font-bold text-[#35221A] truncate">{item.productName}</span>
                  <span className="text-[#8C7B70] text-[11px]">({item.variantInfo})</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-[#35221A] block mb-1">
              Reason for Return
            </label>
            <select
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full text-xs font-mono bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
            >
              <option value="Size fit issue / too small">Size fit issue — too small</option>
              <option value="Size fit issue / too large">Size fit issue — too large</option>
              <option value="Color or fabric different from expectations">Color or fabric different from expectations</option>
              <option value="Manufacturing defect / stitch imperfection">Manufacturing defect / stitch imperfection</option>
              <option value="Changed mind">Changed mind</option>
            </select>
          </div>

          <div>
            <label className="text-xs font-mono font-bold uppercase tracking-wider text-[#35221A] block mb-1">
              Additional Notes (Optional)
            </label>
            <textarea
              value={returnNotes}
              onChange={(e) => setReturnNotes(e.target.value)}
              placeholder="Any details to help our inspection team..."
              rows={2}
              className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl p-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
            />
          </div>
        </div>
      </ConfirmationModal>
    </div>
  );
}
