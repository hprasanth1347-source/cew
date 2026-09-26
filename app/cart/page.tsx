"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Trash2, ArrowRight, ShoppingBag, ShieldCheck, Tag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartPage() {
  const {
    items,
    itemCount,
    subtotal,
    discount,
    shipping,
    total,
    freeShippingThreshold,
    freeShippingShortfall,
    updateQuantity,
    removeFromCart,
    appliedCoupon,
    applyCoupon,
    removeCoupon,
  } = useCart();

  const [couponInput, setCouponInput] = useState("");
  const [couponErr, setCouponErr] = useState("");
  const [applying, setApplying] = useState(false);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    setApplying(true);
    setCouponErr("");
    const res = await applyCoupon(couponInput.trim());
    if (!res.success) {
      setCouponErr(res.message || "Invalid coupon");
    } else {
      setCouponInput("");
    }
    setApplying(false);
  };

  const shippingPercent = Math.min(
    100,
    Math.round(((freeShippingThreshold - freeShippingShortfall) / freeShippingThreshold) * 100)
  );

  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-6 border-b border-[#E7D6C1] mb-8">
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-[#35221A] uppercase font-serif"
          >
            SHOPPING CART ({itemCount})
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="py-24 text-center flex flex-col items-center justify-center bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-8 max-w-2xl mx-auto">
            <ShoppingBag className="w-16 h-16 text-[#B89F87] mb-4 stroke-[1]" />
            <h2 className="text-2xl font-bold font-serif text-[#35221A] uppercase tracking-wider mb-2">
              YOUR STORY STARTS HERE
            </h2>
            <p className="text-sm text-[#6B4633] mb-8 max-w-md">
              Your cart is waiting for something special. Explore our latest drops and wardrobe staples.
            </p>
            <Link
              href="/shop"
              className="px-8 py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md"
            >
              EXPLORE COLLECTION →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Items Column */}
            <div className="lg:col-span-8">
              {/* Free Shipping Alert Bar */}
              <div className="bg-[#F1E5D5] p-4 rounded-xl border border-[#E7D6C1] mb-6 text-xs">
                {freeShippingShortfall > 0 ? (
                  <p className="text-[#4B2F23] mb-2 font-medium">
                    Add <span className="font-bold text-[#35221A]">₹{freeShippingShortfall}</span> more to unlock <span className="font-bold">FREE SHIPPING</span>
                  </p>
                ) : (
                  <p className="text-green-800 font-bold mb-2">
                    ✓ You qualify for FREE Pan-India Express Delivery!
                  </p>
                )}
                <div className="w-full bg-[#E7D6C1] h-2 rounded-full overflow-hidden">
                  <div
                    className="bg-[#6B4633] h-full transition-all duration-500 rounded-full"
                    style={{ width: `${shippingPercent}%` }}
                  />
                </div>
              </div>

              {/* Items Table */}
              <div className="bg-[#FFF9F1] rounded-2xl border border-[#E7D6C1] divide-y divide-[#E7D6C1] overflow-hidden">
                {items.map((item) => (
                  <div key={item.id} className="p-4 sm:p-6 flex gap-4 sm:gap-6 items-center">
                    <div className="w-20 h-24 sm:w-24 sm:h-28 rounded-lg overflow-hidden bg-[#F1E5D5] flex-shrink-0">
                      <img src={item.imageUrl} alt={item.productName} className="w-full h-full object-cover" />
                    </div>

                    <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="font-semibold text-sm sm:text-base text-[#2B1B14] hover:text-[#6B4633] transition"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs text-[#6B4633] mt-1">
                          Size: {item.size} • Color: {item.color}
                        </p>
                        <p className="text-xs font-bold text-[#35221A] mt-2 sm:hidden">
                          ₹{item.price.toLocaleString("en-IN")} each
                        </p>
                      </div>

                      {/* Quantity */}
                      <div className="flex items-center gap-4">
                        <div className="flex items-center border border-[#B89F87] rounded-lg overflow-hidden bg-[#FFF9F1]">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="px-3 py-1 text-xs text-[#35221A] hover:bg-[#E7D6C1]"
                          >
                            -
                          </button>
                          <span className="px-3 text-xs font-bold text-[#35221A]">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="px-3 py-1 text-xs text-[#35221A] hover:bg-[#E7D6C1]"
                          >
                            +
                          </button>
                        </div>

                        <span className="hidden sm:block text-base font-bold text-[#35221A] min-w-[80px] text-right">
                          ₹{item.totalPrice.toLocaleString("en-IN")}
                        </span>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-[#8C7B70] hover:text-red-700 transition p-1.5"
                          aria-label="Remove item"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Summary Column */}
            <div className="lg:col-span-4">
              <div className="bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-6 sticky top-28">
                <h3 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-4">
                  ORDER SUMMARY
                </h3>

                {/* Coupon Input */}
                <div className="mb-6">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-[#E7D6C1]/60 border border-[#B89F87] px-3 py-2 rounded-lg text-xs">
                      <span className="font-bold text-[#35221A] flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-[#6B4633]" /> {appliedCoupon} applied (-₹{discount})
                      </span>
                      <button onClick={removeCoupon} className="text-xs text-red-700 font-bold hover:underline">
                        Remove
                      </button>
                    </div>
                  ) : (
                    <form onSubmit={handleCoupon} className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Coupon code (e.g. STORY10)"
                        className="flex-1 bg-[#FFF9F1] border border-[#B89F87] text-xs px-3 py-2 rounded-lg text-[#35221A] uppercase focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={applying}
                        className="px-4 py-2 bg-[#4B2F23] text-[#FFF9F1] text-xs font-bold rounded-lg uppercase transition hover:bg-[#35221A]"
                      >
                        Apply
                      </button>
                    </form>
                  )}
                  {couponErr && <p className="text-[11px] text-red-600 mt-1">{couponErr}</p>}
                </div>

                <div className="space-y-3 text-xs sm:text-sm text-[#4B2F23] pb-4 border-b border-[#E7D6C1]">
                  <div className="flex justify-between">
                    <span>Subtotal</span>
                    <span className="font-bold text-[#35221A]">₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-green-800 font-bold">
                      <span>Discount</span>
                      <span>-₹{discount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>Shipping</span>
                    <span>{shipping === 0 ? "FREE" : `₹${shipping}`}</span>
                  </div>
                </div>

                <div className="py-4 flex justify-between text-base font-extrabold text-[#35221A]">
                  <span>Grand Total</span>
                  <span>₹{total.toLocaleString("en-IN")}</span>
                </div>

                <Link
                  href="/checkout"
                  className="w-full py-4 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md flex items-center justify-center gap-2 mt-2"
                >
                  <span>PROCEED TO CHECKOUT</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <div className="mt-6 flex items-center justify-center gap-2 text-[11px] text-[#6B4633]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>256-bit SSL encrypted & Razorpay verified</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
