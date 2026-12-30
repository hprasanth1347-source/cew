"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  ArrowRight,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useCart } from "@/context/CartContext";
import { useDashboard } from "@/components/dashboard/DashboardLayout";
import EmptyState from "@/components/dashboard/EmptyState";
import { ListSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";

interface CustomerCartItem {
  id: string;
  productName: string;
  productSlug: string;
  size: string;
  color: string;
  price: number;
  totalPrice: number;
  quantity: number;
  stock: number;
  imageUrl?: string;
}

interface CustomerCartData {
  items: CustomerCartItem[];
  itemCount: number;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  freeShippingThreshold: number;
  freeShippingShortfall: number;
}

export default function CustomerCartPage() {
  const { success, error: toastError } = useToast();
  const { refreshCart } = useCart();
  const { refreshDashboard } = useDashboard();

  const [cartData, setCartData] = useState<CustomerCartData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const fetchCart = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me/cart");
      if (!res.ok) throw new Error("Failed to load cart");
      const json = await res.json();
      if (json.success) {
        setCartData(json.data);
      } else {
        throw new Error(json.message || "Failed to load cart");
      }
    } catch (err: unknown) {
      console.error("Cart load error:", err);
      setError("Unable to load cart. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCart();
  }, []);

  const handleUpdateQuantity = async (itemId: string, newQty: number) => {
    setUpdatingId(itemId);
    try {
      const res = await fetch("/api/me/cart", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ itemId, quantity: newQty }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCartData(data.data);
        await refreshCart();
        refreshDashboard();
      } else {
        toastError(data.message || "Failed to update quantity");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  };

  const handleRemove = async (itemId: string) => {
    setUpdatingId(itemId);
    try {
      const res = await fetch(`/api/me/cart?itemId=${itemId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCartData(data.data);
        success("Piece removed from shopping bag");
        await refreshCart();
        refreshDashboard();
      } else {
        toastError(data.message || "Failed to remove item");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return <ListSkeleton count={4} />;
  }

  if (error || !cartData) {
    return <ErrorState message={error || undefined} onRetry={fetchCart} />;
  }

  const items = cartData.items || [];

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            SHOPPING BAG
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            MY CART ({cartData.itemCount} {cartData.itemCount === 1 ? "PIECE" : "PIECES"})
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Review garments in your bag. Garment reserves are held during active checkout sessions.
          </p>
        </div>

        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold tracking-wider uppercase text-[#6B4633] hover:text-[#35221A] transition self-start sm:self-auto group"
        >
          <span>Continue Shopping</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {items.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="w-6 h-6 stroke-[1.5]" />}
          title="Your shopping bag is empty"
          description="Your bag is waiting for its first luxury staple. Explore our collection of 400 GSM hoodies and heavyweight tees."
          actionText="Explore Atelier Shop"
          actionHref="/shop"
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Items List (8 cols) */}
          <div className="lg:col-span-8 space-y-4">
            {/* Free shipping progress indicator */}
            {cartData.freeShippingShortfall > 0 ? (
              <div className="p-4 rounded-xl bg-[#FAF5EE] border border-[#E7D6C1] flex items-center justify-between text-xs text-[#6B4633]">
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-[#D4AF37]" />
                  <span>
                    Add <strong>₹{cartData.freeShippingShortfall.toLocaleString("en-IN")}</strong> more to unlock Free Express Shipping.
                  </span>
                </div>
                <Link href="/shop" className="font-mono font-bold uppercase text-[11px] underline">
                  Add more
                </Link>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-[#EAF3EA] border border-[#BDDEC0] flex items-center gap-2 text-xs text-[#1E562A] font-semibold">
                <ShieldCheck className="w-4 h-4" />
                <span>You qualify for Complimentary Atelier Pan-India Shipping!</span>
              </div>
            )}

            <div className="space-y-3">
              {items.map((item) => {
                const isItemUpdating = updatingId === item.id;

                return (
                  <div
                    key={item.id}
                    className="p-4 sm:p-5 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4 flex-1 min-w-0">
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
                            <ShoppingBag className="w-6 h-6 stroke-[1]" />
                          </div>
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <Link href={`/products/${item.productSlug}`}>
                          <h4 className="text-sm font-bold text-[#35221A] truncate hover:text-[#6B4633] transition">
                            {item.productName}
                          </h4>
                        </Link>
                        <p className="text-xs text-[#6B4633] mt-0.5 font-sans">
                          Size: {item.size} · Color: {item.color}
                        </p>
                        <div className="flex items-center gap-4 mt-2">
                          <button
                            onClick={() => handleRemove(item.id)}
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-[#8C7B70] hover:text-[#991B1B] transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>

                    {/* Quantity Controls & Price */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-[#F1E5D5] gap-3">
                      <div className="flex items-center border border-[#D3C4AC] rounded-lg bg-[#FAF9F6] overflow-hidden">
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                          disabled={isItemUpdating}
                          className="w-8 h-8 flex items-center justify-center text-[#4B2F23] hover:bg-[#EFE5D8] transition disabled:opacity-50"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-9 text-center font-mono text-xs font-bold text-[#35221A]">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                          disabled={isItemUpdating || item.quantity >= item.stock}
                          className="w-8 h-8 flex items-center justify-center text-[#4B2F23] hover:bg-[#EFE5D8] transition disabled:opacity-50"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="text-right">
                        <div className="text-base font-black text-[#35221A] font-mono">
                          ₹{item.totalPrice.toLocaleString("en-IN")}
                        </div>
                        <div className="text-[10px] text-[#8C7B70] font-mono">
                          (₹{item.price.toLocaleString("en-IN")} each)
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Financial Summary Card (4 cols) */}
          <div className="lg:col-span-4">
            <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] shadow-xs space-y-5 sticky top-24">
              <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                ORDER SUMMARY
              </h3>

              <div className="space-y-2.5 text-xs font-mono">
                <div className="flex justify-between text-[#6B4633]">
                  <span>Subtotal</span>
                  <span>₹{cartData.subtotal.toLocaleString("en-IN")}</span>
                </div>

                {cartData.discount > 0 && (
                  <div className="flex justify-between text-[#1E562A] font-bold">
                    <span>Discount</span>
                    <span>-₹{cartData.discount.toLocaleString("en-IN")}</span>
                  </div>
                )}

                <div className="flex justify-between text-[#6B4633]">
                  <span>Estimated Shipping</span>
                  <span>
                    {cartData.shipping === 0 ? "FREE" : `₹${cartData.shipping}`}
                  </span>
                </div>

                <div className="pt-4 border-t border-[#E7D6C1] flex justify-between items-baseline text-[#35221A]">
                  <span className="text-sm font-bold uppercase font-sans">
                    Estimated Total
                  </span>
                  <span className="text-2xl font-black font-serif">
                    ₹{cartData.total.toLocaleString("en-IN")}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full py-3.5 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-[0.18em] uppercase transition shadow-md active:scale-95 flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <div className="pt-2 text-center text-[10px] text-[#8C7B70] font-sans leading-relaxed">
                Taxes calculated at checkout. Secured by 256-bit SSL encryption.
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
