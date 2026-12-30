"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import Script from "next/script";
import { useRouter } from "next/navigation";
import {
  ShieldCheck,
  CreditCard,
  Truck,
  Lock,
  ArrowRight,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function CheckoutPage() {
  const router = useRouter();
  const { items, subtotal, discount, shipping, total, appliedCoupon, refreshCart } = useCart();
  const { user } = useAuth();
  const { success, error } = useToast();

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Address fields
  const [formData, setFormData] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    addressLine1: "",
    addressLine2: "",
    city: "",
    state: "Maharashtra",
    postalCode: "",
    country: "India",
    notes: "",
    saveAddress: true,
  });

  const [paymentMethod, setPaymentMethod] = useState<"RAZORPAY" | "COD">("RAZORPAY");
  const [isProcessing, setIsProcessing] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState("");

  useEffect(() => {
    // Generate fresh idempotency key per checkout session
    setIdempotencyKey(`idem_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`);

    // Auto-fill user details if logged in
    if (user) {
      setFormData((prev) => ({
        ...prev,
        customerName: user.name || prev.customerName,
        customerEmail: user.email || prev.customerEmail,
        customerPhone: user.phone || prev.customerPhone,
      }));
    }
  }, [user]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleAddressSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName || !formData.customerEmail || !formData.customerPhone || !formData.addressLine1 || !formData.postalCode) {
      error("Please fill in all required shipping fields");
      return;
    }
    setStep(2);
  };

  const handlePlaceOrder = async () => {
    if (items.length === 0) {
      error("Your cart is empty");
      return;
    }

    setIsProcessing(true);

    try {
      // 1. Create order on server
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          items: items.map((i) => ({ variantId: i.variantId, quantity: i.quantity })),
          couponCode: appliedCoupon || undefined,
          idempotencyKey,
          gateway: paymentMethod,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        error(json.message || "Failed to initiate order");
        setIsProcessing(false);
        return;
      }

      const { orderId, orderNumber } = json.data;

      // 2. Handle Payment Flow
      if (paymentMethod === "COD") {
        success(`Order #${orderNumber} placed successfully with Cash on Delivery!`);
        await refreshCart();
        router.push(`/account/orders/${orderId}?confirmed=true`);
        return;
      }

      // Online Razorpay Payment
      const payRes = await fetch("/api/payments/razorpay/create-order", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId }),
      });

      const payData = await payRes.json();
      if (!payRes.ok) {
        error(payData.message || "Payment initialization failed");
        setIsProcessing(false);
        return;
      }

      const { gatewayOrderId } = payData.data;

      const RazorpayCtor = (
        window as unknown as {
          Razorpay?: new (opts: Record<string, unknown>) => { open: () => void };
        }
      ).Razorpay;

      if (!RazorpayCtor) {
        error("Razorpay checkout failed to load. Please refresh and try again.");
        setIsProcessing(false);
        return;
      }

      const options = {
        key: payData.data.keyId,
        amount: payData.data.amount,
        currency: payData.data.currency,
        name: "SIDZIL",
        description: `Order #${orderNumber}`,
        order_id: gatewayOrderId,
        handler: async function (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) {
          const verifyRes = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              orderId,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            }),
          });

          if (verifyRes.ok) {
            success(`Payment successful! Order #${orderNumber} confirmed.`);
            await refreshCart();
            router.push(`/account/orders/${orderId}?confirmed=true`);
          } else {
            error("Payment verification failed on server");
            setIsProcessing(false);
          }
        },
        modal: {
          ondismiss: () => {
            setIsProcessing(false);
          },
        },
        prefill: {
          name: formData.customerName,
          email: formData.customerEmail,
          contact: formData.customerPhone,
        },
        theme: {
          color: "#4B2F23",
        },
      };

      const rzp = new RazorpayCtor(options);
      rzp.open();
      return;
    } catch (err: unknown) {
      console.error("Order placement error:", err);
      error("Network error during checkout. Please try again.");
      setIsProcessing(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="pt-32 pb-24 text-center max-w-md mx-auto px-4">
        <h2 className="text-2xl font-bold font-serif text-[#35221A] mb-3">YOUR CART IS EMPTY</h2>
        <p className="text-sm text-[#6B4633] mb-6">Add items to your cart before proceeding to checkout.</p>
        <Link href="/shop" className="px-6 py-3 bg-[#4B2F23] text-[#FFF9F1] rounded-full text-xs font-bold uppercase tracking-wider">
          Return to Shop
        </Link>
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Checkout Steps Progress */}
        <div className="py-6 border-b border-[#E7D6C1] mb-10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#35221A] uppercase">
              SECURE CHECKOUT
            </h1>
            <p className="text-xs text-[#6B4633] mt-0.5">SIDZIL Guaranteed Secure Transaction</p>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold">
            <span className={`flex items-center gap-1.5 ${step >= 1 ? "text-[#35221A] font-bold" : "text-[#B89F87]"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 1 ? "bg-[#4B2F23] text-white" : "bg-[#E7D6C1]"}`}>1</span>
              Address
            </span>
            <span className="w-6 h-[1px] bg-[#B89F87]" />
            <span className={`flex items-center gap-1.5 ${step >= 2 ? "text-[#35221A] font-bold" : "text-[#B89F87]"}`}>
              <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step >= 2 ? "bg-[#4B2F23] text-white" : "bg-[#E7D6C1]"}`}>2</span>
              Payment
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
          {/* Main Form Area */}
          <div className="lg:col-span-7">
            {step === 1 && (
              <form onSubmit={handleAddressSubmit} className="bg-[#FFF9F1] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8 shadow-sm">
                <h2 className="text-lg font-bold font-serif uppercase tracking-wider text-[#35221A] mb-6 flex items-center gap-2">
                  <span>1. SHIPPING ADDRESS</span>
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      name="customerName"
                      value={formData.customerName}
                      onChange={handleInputChange}
                      placeholder="e.g. Arjun Verma"
                      className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      required
                      name="customerPhone"
                      value={formData.customerPhone}
                      onChange={handleInputChange}
                      placeholder="+91 98765 43210"
                      className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                    />
                  </div>
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                    Email Address *
                  </label>
                  <input
                    type="email"
                    required
                    name="customerEmail"
                    value={formData.customerEmail}
                    onChange={handleInputChange}
                    placeholder="arjun@example.com (for order & tracking confirmation)"
                    className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                    Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    name="addressLine1"
                    value={formData.addressLine1}
                    onChange={handleInputChange}
                    placeholder="House/Flat number, Building name, Street"
                    className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                  />
                </div>

                <div className="mb-4">
                  <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                    Apartment, Landmark, Suite (Optional)
                  </label>
                  <input
                    type="text"
                    name="addressLine2"
                    value={formData.addressLine2}
                    onChange={handleInputChange}
                    placeholder="Near City Mall, Floor 4"
                    className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
                  <div>
                    <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                      City *
                    </label>
                    <input
                      type="text"
                      required
                      name="city"
                      value={formData.city}
                      onChange={handleInputChange}
                      placeholder="Mumbai"
                      className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                      State *
                    </label>
                    <input
                      type="text"
                      required
                      name="state"
                      value={formData.state}
                      onChange={handleInputChange}
                      className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                      PIN Code *
                    </label>
                    <input
                      type="text"
                      required
                      name="postalCode"
                      value={formData.postalCode}
                      onChange={handleInputChange}
                      placeholder="400050"
                      className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-4 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md flex items-center justify-center gap-2"
                >
                  <span>CONTINUE TO PAYMENT</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}

            {step === 2 && (
              <div className="bg-[#FFF9F1] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8 shadow-sm">
                <div className="flex items-center justify-between pb-4 border-b border-[#E7D6C1] mb-6">
                  <h2 className="text-lg font-bold font-serif uppercase tracking-wider text-[#35221A]">
                    2. PAYMENT METHOD
                  </h2>
                  <button
                    onClick={() => setStep(1)}
                    className="text-xs text-[#6B4633] underline font-semibold"
                  >
                    Edit Address
                  </button>
                </div>

                <div className="p-3.5 rounded-xl bg-[#F7F0E6] border border-[#E7D6C1] mb-6 text-xs text-[#4B2F23]">
                  <p><strong>Deliver to:</strong> {formData.customerName} ({formData.customerPhone})</p>
                  <p>{formData.addressLine1}, {formData.city}, {formData.state} - {formData.postalCode}</p>
                </div>

                {/* Payment Options */}
                <div className="space-y-3 mb-8">
                  {/* Razorpay Online */}
                  <label
                    className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition ${
                      paymentMethod === "RAZORPAY"
                        ? "border-[#4B2F23] bg-[#F7F0E6] shadow-sm"
                        : "border-[#E7D6C1] bg-[#FFF9F1] hover:bg-[#F7F0E6]/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="RAZORPAY"
                      checked={paymentMethod === "RAZORPAY"}
                      onChange={() => setPaymentMethod("RAZORPAY")}
                      className="mt-1 accent-[#4B2F23]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <CreditCard className="w-4 h-4 text-[#6B4633]" />
                        <span className="font-bold text-sm text-[#35221A]">
                          Razorpay (UPI, Google Pay, PhonePe, Cards, NetBanking)
                        </span>
                      </div>
                      <p className="text-xs text-[#6B4633] mt-1">
                        Instant zero-fee payment with instant order confirmation.
                      </p>
                    </div>
                  </label>

                  {/* Cash on Delivery */}
                  <label
                    className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition ${
                      paymentMethod === "COD"
                        ? "border-[#4B2F23] bg-[#F7F0E6] shadow-sm"
                        : "border-[#E7D6C1] bg-[#FFF9F1] hover:bg-[#F7F0E6]/50"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value="COD"
                      checked={paymentMethod === "COD"}
                      onChange={() => setPaymentMethod("COD")}
                      className="mt-1 accent-[#4B2F23]"
                    />
                    <div>
                      <div className="flex items-center gap-2">
                        <Truck className="w-4 h-4 text-[#6B4633]" />
                        <span className="font-bold text-sm text-[#35221A]">Cash on Delivery (COD)</span>
                      </div>
                      <p className="text-xs text-[#6B4633] mt-1">
                        Pay in cash or UPI to courier partner upon delivery.
                      </p>
                    </div>
                  </label>
                </div>

                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  disabled={isProcessing}
                  className="w-full py-4 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md hover:shadow-xl disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  <Lock className="w-4 h-4" />
                  <span>{isProcessing ? "PROCESSING ORDER..." : `PAY ₹${total.toLocaleString("en-IN")}`}</span>
                </button>
              </div>
            )}
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5">
            <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 sticky top-28">
              <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4">
                ITEMS IN YOUR ORDER ({items.length})
              </h3>

              <div className="divide-y divide-[#E7D6C1] max-h-60 overflow-y-auto mb-4 scrollbar-none pr-1">
                {items.map((item) => (
                  <div key={item.id} className="py-2.5 flex items-center gap-3">
                    <div className="relative w-12 h-14 rounded bg-[#F1E5D5] overflow-hidden shrink-0">
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        fill
                        sizes="48px"
                        unoptimized={item.imageUrl.startsWith("data:") || item.imageUrl.startsWith("blob:")}
                        className="object-cover"
                      />
                    </div>
                    <div className="flex-1 text-xs">
                      <p className="font-semibold text-[#35221A] line-clamp-1">{item.productName}</p>
                      <p className="text-[#6B4633]">Size: {item.size} • Qty: {item.quantity}</p>
                    </div>
                    <span className="text-xs font-bold text-[#35221A]">
                      ₹{item.totalPrice.toLocaleString("en-IN")}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 text-xs text-[#4B2F23] pt-4 border-t border-[#E7D6C1]">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="font-semibold text-[#35221A]">₹{subtotal.toLocaleString("en-IN")}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-green-800 font-semibold">
                    <span>Discount</span>
                    <span>-₹{discount.toLocaleString("en-IN")}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Shipping</span>
                  <span>{shipping === 0 ? "FREE" : `₹${shipping}`}</span>
                </div>
                <div className="pt-2 border-t border-[#E7D6C1] flex justify-between text-base font-extrabold text-[#35221A]">
                  <span>Total</span>
                  <span>₹{total.toLocaleString("en-IN")}</span>
                </div>
              </div>

              <div className="mt-6 pt-4 border-t border-[#E7D6C1] flex items-center justify-center gap-2 text-[11px] text-[#6B4633]">
                <ShieldCheck className="w-4 h-4" />
                <span>100% Encrypted & Safe Checkout</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
