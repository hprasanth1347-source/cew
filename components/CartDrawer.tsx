"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { X, Trash2, ShoppingBag, ArrowRight, Tag } from "lucide-react";
import { useCart } from "@/context/CartContext";

export default function CartDrawer() {
  const pathname = usePathname();

  const {
    isCartOpen,
    closeCart,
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
  const [applying, setApplying] = useState(false);
  const [couponErr, setCouponErr] = useState("");

  useEffect(() => {
    if (!isCartOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeCart();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isCartOpen, closeCart]);

  if (pathname?.startsWith("/admin")) return null;

  const handleApplyCoupon = async (e: React.FormEvent) => {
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
    <AnimatePresence>
      {isCartOpen && (
        <div className="fixed inset-0 z-50 overflow-hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={closeCart}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
          />

          {/* Drawer container */}
          <div className="fixed inset-y-0 right-0 max-w-full flex pl-0 sm:pl-10">
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "spring", damping: 30, stiffness: 300 }}
              className="w-screen max-w-md bg-[#FAF9F6] text-[#2B1B14] flex flex-col justify-between shadow-2xl border-l border-[#E7D6C1]"
            >
              {/* Top Drawer Header */}
              <div className="p-4 sm:p-6 border-b border-[#E7D6C1] flex items-center justify-between bg-[#F7F0E6]">
                <div className="flex items-center gap-2">
                  <ShoppingBag className="w-5 h-5 text-[#6B4633]" />
                  <h2 className="text-base sm:text-lg font-bold font-serif uppercase tracking-wider text-[#35221A]">
                    YOUR CART ({itemCount})
                  </h2>
                </div>
                <button
                  onClick={closeCart}
                  className="p-1.5 text-[#6B4633] hover:text-[#35221A] transition rounded-full hover:bg-[#E7D6C1]"
                  aria-label="Close cart drawer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Free Shipping Bar */}
              <div className="bg-[#F1E5D5] px-6 py-3 border-b border-[#E7D6C1] text-xs">
                {freeShippingShortfall > 0 ? (
                  <p className="text-[#4B2F23] mb-1.5">
                    Add <span className="font-bold text-[#35221A]">₹{freeShippingShortfall}</span> more to unlock <span className="font-bold">FREE SHIPPING</span>
                  </p>
                ) : (
                  <p className="text-green-800 font-bold mb-1.5 flex items-center gap-1">
                    ✓ You have unlocked FREE Express Delivery!
                  </p>
                )}
                <div className="w-full bg-[#E7D6C1] h-1.5 rounded-full overflow-hidden">
                  <div
                    className="bg-[#6B4633] h-full transition-all duration-500 rounded-full"
                    style={{ width: `${shippingPercent}%` }}
                  />
                </div>
              </div>

              {/* Items List */}
              <div className="flex-1 overflow-y-auto p-6 divide-y divide-[#E7D6C1]">
                {items.length === 0 ? (
                  <div className="h-full flex flex-col items-center justify-center text-center py-12">
                    <ShoppingBag className="w-12 h-12 text-[#B89F87] mb-3 stroke-[1]" />
                    <h3 className="text-base font-bold font-serif text-[#35221A] uppercase tracking-wider">
                      YOUR STORY STARTS HERE
                    </h3>
                    <p className="text-xs text-[#6B4633] mt-1 mb-6 max-w-xs">
                      Your cart is waiting for something special.
                    </p>
                    <Link
                      href="/shop"
                      onClick={closeCart}
                      className="px-6 py-2.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition shadow"
                    >
                      SHOP NOW →
                    </Link>
                  </div>
                ) : (
                  items.map((item) => (
                    <div key={item.id} className="py-4 flex gap-4">
                      {/* Image */}
                      <div className="relative w-20 h-24 rounded-lg overflow-hidden bg-[#F1E5D5] flex-shrink-0">
                        <Image
                          src={item.imageUrl}
                          alt={item.productName}
                          fill
                          sizes="80px"
                          unoptimized={item.imageUrl.startsWith("data:") || item.imageUrl.startsWith("blob:")}
                          className="object-cover"
                        />
                      </div>

                      {/* Info */}
                      <div className="flex-1 flex flex-col justify-between">
                        <div>
                          <div className="flex justify-between items-start">
                            <h4 className="text-sm font-semibold text-[#2B1B14] line-clamp-1">
                              {item.productName}
                            </h4>
                            <button
                              onClick={() => removeFromCart(item.id)}
                              className="text-[#8C7B70] hover:text-red-700 transition p-1"
                              aria-label="Remove item"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <p className="text-xs text-[#6B4633] mt-0.5">
                            Size: {item.size} • Color: {item.color}
                          </p>
                        </div>

                        <div className="flex justify-between items-center mt-3">
                          {/* Quantity Selector */}
                          <div className="flex items-center border border-[#B89F87] rounded-md overflow-hidden bg-[#FAF9F6]">
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity - 1)}
                              className="px-2 py-0.5 text-xs text-[#35221A] hover:bg-[#E7D6C1]"
                            >
                              -
                            </button>
                            <span className="px-2 text-xs font-semibold text-[#35221A]">
                              {item.quantity}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, item.quantity + 1)}
                              className="px-2 py-0.5 text-xs text-[#35221A] hover:bg-[#E7D6C1]"
                            >
                              +
                            </button>
                          </div>

                          {/* Item Price */}
                          <span className="text-sm font-bold text-[#35221A]">
                            ₹{item.totalPrice.toLocaleString("en-IN")}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Bottom Checkout Actions */}
              {items.length > 0 && (
                <div className="p-4 sm:p-6 bg-[#F7F0E6] border-t border-[#E7D6C1] pb-safe">
                  {/* Coupon Input */}
                  <div className="mb-4">
                    {appliedCoupon ? (
                      <div className="flex items-center justify-between bg-[#E7D6C1]/50 border border-[#B89F87] px-3 py-1.5 rounded-lg text-xs">
                        <span className="flex items-center gap-1.5 font-bold text-[#35221A]">
                          <Tag className="w-3.5 h-3.5 text-[#6B4633]" /> {appliedCoupon} applied (-₹{discount})
                        </span>
                        <button
                          onClick={removeCoupon}
                          className="text-xs text-red-700 font-semibold hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleApplyCoupon} className="flex gap-2">
                        <input
                          type="text"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value)}
                          placeholder="Coupon code (e.g. STORY10)"
                          className="flex-1 bg-[#FAF9F6] border border-[#B89F87] text-xs px-3 py-2 rounded-lg text-[#35221A] uppercase focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={applying}
                          className="px-4 py-2 bg-[#4B2F23] text-[#FAF9F6] text-xs font-bold rounded-lg uppercase transition hover:bg-[#35221A]"
                        >
                          Apply
                        </button>
                      </form>
                    )}
                    {couponErr && <p className="text-[11px] text-red-600 mt-1">{couponErr}</p>}
                  </div>

                  {/* Calculations */}
                  <div className="flex flex-col gap-1.5 text-xs text-[#4B2F23] mb-4">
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
                      <span>Estimated Shipping</span>
                      <span>{shipping === 0 ? "FREE" : `₹${shipping}`}</span>
                    </div>
                    <div className="border-t border-[#E7D6C1] pt-2 flex justify-between text-sm font-bold text-[#35221A]">
                      <span>Total</span>
                      <span>₹{total.toLocaleString("en-IN")}</span>
                    </div>
                  </div>

                  {/* Proceed to Checkout Button */}
                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="w-full py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md flex items-center justify-center gap-2"
                  >
                    <span>PROCEED TO CHECKOUT</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      )}
    </AnimatePresence>
  );
}
