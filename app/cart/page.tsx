"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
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

  const shippingPercent =
    freeShippingThreshold <= 0
      ? 100
      : Math.min(
          100,
          Math.max(0, Math.round(((freeShippingThreshold - freeShippingShortfall) / freeShippingThreshold) * 100))
        );

  return (
    <div className="pt-28 pb-20 bg-[#FAF9F6] min-h-screen text-[#121214]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-6 border-b border-[#E5E2DA] mb-8">
          <div className="flex items-baseline justify-between">
            <h1 className="font-display text-3xl sm:text-4xl font-black tracking-tight text-[#121214] uppercase">
              SHOPPING BAG
            </h1>
            <span className="font-mono text-xs text-[#686660] tracking-widest uppercase">
              [ {itemCount} {itemCount === 1 ? "PIECE" : "PIECES"} IN VIEW ]
            </span>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="py-24 text-center flex flex-col items-center justify-center bg-[#FFFFFF] border border-[#E5E2DA] p-10 max-w-xl mx-auto">
            <ShoppingBag className="w-14 h-14 text-[#A09D95] mb-5 stroke-[1.2]" />
            <h2 className="font-display text-2xl font-black text-[#121214] uppercase tracking-tight mb-2">
              YOUR BAG IS EMPTY
            </h2>
            <p className="text-xs sm:text-sm text-[#686660] font-sans mb-8 max-w-sm leading-relaxed">
              Explore the current capsule collection for heavyweight essentials and architectural cuts.
            </p>
            <Link
              href="/shop"
              className="px-8 py-4 bg-[#121214] hover:bg-[#C85A32] text-[#FAF9F5] text-xs font-mono font-bold tracking-widest uppercase transition-all shadow-sm"
            >
              EXPLORE CATALOGUE →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Items Column */}
            <div className="lg:col-span-8">
              {/* Free Shipping Alert Bar */}
              <div className="bg-[#FFFFFF] p-4 border border-[#E5E2DA] mb-6 text-xs font-mono">
                {freeShippingShortfall > 0 ? (
                  <p className="text-[#121214] mb-2">
                    Add <span className="font-bold text-[#C85A32]">₹{freeShippingShortfall}</span> more to unlock <span className="font-bold">COMPLIMENTARY SHIPPING</span>
                  </p>
                ) : (
                  <p className="text-emerald-700 font-bold mb-2">
                    ✓ Complimentary Pan-India Express Delivery Unlocked!
                  </p>
                )}
                <div className="w-full bg-[#E5E2DA] h-1.5 overflow-hidden">
                  <div
                    className="bg-[#C85A32] h-full transition-all duration-500"
                    style={{ width: `${shippingPercent}%` }}
                  />
                </div>
              </div>

              {/* Items Table */}
              <div className="bg-[#FFFFFF] border border-[#E5E2DA] divide-y divide-[#E5E2DA] overflow-hidden">
                {items.map((item) => (
                  <div key={item.id} className="p-4 sm:p-6 flex gap-4 sm:gap-6 items-center">
                    <div className="relative w-20 h-24 sm:w-24 sm:h-32 bg-[#E8E6DF] border border-[#E5E2DA] flex-shrink-0 overflow-hidden">
                      <Image
                        src={item.imageUrl}
                        alt={item.productName}
                        fill
                        sizes="96px"
                        unoptimized={item.imageUrl.startsWith("data:") || item.imageUrl.startsWith("blob:")}
                        className="object-cover"
                      />
                    </div>

                    <div className="flex-1 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <Link
                          href={`/products/${item.productSlug}`}
                          className="font-bold text-sm sm:text-base text-[#121214] hover:text-[#C85A32] transition uppercase tracking-tight"
                        >
                          {item.productName}
                        </Link>
                        <p className="text-xs font-mono text-[#686660] mt-1 uppercase">
                          SIZE: {item.size} · COLOR: {item.color}
                        </p>
                        <p className="text-xs font-mono font-bold text-[#121214] mt-2 sm:hidden tabular-nums">
                          ₹{item.price.toLocaleString("en-IN")} each
                        </p>
                      </div>

                      {/* Quantity */}
                      <div className="flex items-center gap-4">
                        <div className="flex items-center border border-[#E5E2DA] bg-[#FAF9F5]">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="px-3 py-1.5 text-xs text-[#121214] hover:bg-[#E5E2DA] transition"
                          >
                            -
                          </button>
                          <span className="px-3 text-xs font-mono font-bold text-[#121214]">{item.quantity}</span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="px-3 py-1.5 text-xs text-[#121214] hover:bg-[#E5E2DA] transition"
                          >
                            +
                          </button>
                        </div>

                        <span className="hidden sm:block text-sm font-mono font-bold text-[#121214] min-w-[80px] text-right tabular-nums">
                          ₹{item.totalPrice.toLocaleString("en-IN")}
                        </span>

                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="text-[#8E8B82] hover:text-red-700 transition p-1.5"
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
              <div className="bg-[#FFFFFF] border border-[#E5E2DA] p-6 sticky top-28 space-y-6">
                <h3 className="font-display text-lg font-black uppercase tracking-tight text-[#121214]">
                  SUMMARY LEDGER
                </h3>

                {/* Coupon Input */}
                <div>
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-[#F4F3EE] border border-[#E5E2DA] px-3 py-2 text-xs font-mono">
                      <span className="font-bold text-[#121214] flex items-center gap-1.5">
                        <Tag className="w-3.5 h-3.5 text-[#C85A32]" /> {appliedCoupon} (-₹{discount})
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
                        placeholder="PROMO CODE"
                        className="flex-1 bg-[#FAF9F5] border border-[#E5E2DA] text-xs font-mono px-3 py-2 text-[#121214] uppercase focus:outline-none focus:border-[#121214]"
                      />
                      <button
                        type="submit"
                        disabled={applying}
                        className="px-4 py-2 bg-[#121214] text-[#FAF9F5] text-xs font-mono font-bold uppercase transition hover:bg-[#C85A32]"
                      >
                        Apply
                      </button>
                    </form>
                  )}
                  {couponErr && <p className="text-[11px] font-mono text-red-600 mt-1">{couponErr}</p>}
                </div>

                <div className="space-y-3 text-xs font-mono text-[#686660] pb-5 border-b border-[#E5E2DA]">
                  <div className="flex justify-between">
                    <span>SUBTOTAL</span>
                    <span className="font-bold text-[#121214] tabular-nums">₹{subtotal.toLocaleString("en-IN")}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-bold">
                      <span>DISCOUNT</span>
                      <span className="tabular-nums">-₹{discount.toLocaleString("en-IN")}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span>ESTIMATED SHIPPING</span>
                    <span className="font-bold text-[#121214]">{shipping === 0 ? "COMPLIMENTARY" : `₹${shipping}`}</span>
                  </div>
                </div>

                <div className="flex justify-between text-base font-display font-black text-[#121214] uppercase">
                  <span>TOTAL DUE</span>
                  <span className="font-mono tabular-nums">₹{total.toLocaleString("en-IN")}</span>
                </div>

                <Link
                  href="/checkout"
                  className="w-full py-4 bg-[#121214] hover:bg-[#C85A32] text-[#FAF9F5] text-xs font-mono font-bold tracking-widest uppercase transition-all shadow-sm flex items-center justify-center gap-2"
                >
                  <span>PROCEED TO CHECKOUT</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>

                <div className="flex items-center justify-center gap-2 text-[10px] font-mono text-[#8E8B82] pt-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#C85A32]" />
                  <span>256-BIT SSL ENCRYPTION · RAZORPAY VERIFIED</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
