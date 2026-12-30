"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, ArrowRight } from "lucide-react";
import WishlistCard from "@/components/dashboard/WishlistCard";
import EmptyState from "@/components/dashboard/EmptyState";
import { GridCardsSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";
import { useToast } from "@/context/ToastContext";
import { useDashboard } from "@/components/dashboard/DashboardLayout";

export default function CustomerWishlistPage() {
  const { success, error: toastError } = useToast();
  const { refreshDashboard } = useDashboard();
  const [items, setItems] = useState<React.ComponentProps<typeof WishlistCard>["item"][]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchWishlist = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me/wishlist");
      if (!res.ok) throw new Error("Failed to load wishlist");
      const json = await res.json();
      if (json.success) {
        setItems(json.data.items);
      } else {
        throw new Error(json.message || "Failed to load wishlist");
      }
    } catch (err: unknown) {
      console.error("Wishlist load error:", err);
      setError("Unable to load wishlist items. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, []);

  const handleRemove = async (itemId: string) => {
    try {
      const res = await fetch(`/api/me/wishlist/${itemId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setItems((prev) => prev.filter((i) => i.id !== itemId));
        success("Piece removed from wishlist");
        refreshDashboard();
      } else {
        toastError(data.message || "Failed to remove item");
      }
    } catch {
      toastError("Network error. Please try again.");
    }
  };

  const handleMovedToCart = () => {
    fetchWishlist();
    refreshDashboard();
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            SAVED PIECES
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            MY WISHLIST ({items.length})
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Curated garments saved for upcoming drops, size restocks, and seasonal capsule additions.
          </p>
        </div>

        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold tracking-wider uppercase text-[#6B4633] hover:text-[#35221A] transition self-start sm:self-auto group"
        >
          <span>Continue Exploring</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* Content */}
      {loading ? (
        <GridCardsSkeleton count={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchWishlist} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<Heart className="w-6 h-6 stroke-[1.5]" />}
          title="No wishlist items"
          description="Save pieces you love and find them here later. Browse our latest heavyweight hoodies and oversized silhouettes."
          actionText="Discover Collection"
          actionHref="/shop"
        />
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((item) => (
            <WishlistCard
              key={item.id}
              item={item}
              onRemove={handleRemove}
              onMovedToCart={handleMovedToCart}
            />
          ))}
        </div>
      )}
    </div>
  );
}
