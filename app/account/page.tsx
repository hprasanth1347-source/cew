"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  Clock,
  CheckCircle2,
  Heart,
  ArrowRight,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { useDashboard } from "@/components/dashboard/DashboardLayout";
import StatCard from "@/components/dashboard/StatCard";
import OrderCard from "@/components/dashboard/OrderCard";
import EmptyState from "@/components/dashboard/EmptyState";
import { OverviewSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";

interface OverviewAddress {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault?: boolean;
}

interface OverviewWishlistItem {
  id: string;
  slug: string;
  name: string;
  price: number;
  imageUrl?: string;
  inStock: boolean;
}

export default function AccountOverviewPage() {
  const { user, stats } = useDashboard();
  const [data, setData] = useState<{
    recentOrders: React.ComponentProps<typeof OrderCard>["order"][];
    recentWishlist: OverviewWishlistItem[];
    user: { addresses?: OverviewAddress[] };
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchOverview = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me");
      if (!res.ok) throw new Error("Failed to load overview");
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      } else {
        throw new Error(json.message || "Failed to load data");
      }
    } catch (err: unknown) {
      console.error("Overview load error:", err);
      setError("Unable to load overview records. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOverview();
  }, []);

  if (loading) {
    return <OverviewSkeleton />;
  }

  if (error || !data) {
    return <ErrorState message={error || undefined} onRetry={fetchOverview} />;
  }

  const defaultAddress = data.user.addresses?.find((a) => a.isDefault) || data.user.addresses?.[0];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* ── Admin Switcher Banner (if user is admin) ───────────────────── */}
      {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
        <div className="p-4 sm:p-5 rounded-2xl bg-gradient-to-r from-[#2A1B14] via-[#3D281E] to-[#2A1B14] border border-[#D4AF37]/40 text-[#FAF9F6] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/20 border border-[#D4AF37]/50 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-[#D4AF37]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-mono font-bold tracking-wider uppercase text-[#D4AF37]">
                  Executive Administrator
                </span>
                <span className="px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-[#D4AF37] text-[#1A120B]">
                  ADMIN
                </span>
              </div>
              <p className="text-xs text-[#FAF9F6]/85 mt-0.5">
                You are currently previewing the customer atelier dashboard. Switch to your full store management controls.
              </p>
            </div>
          </div>

          <Link
            href="/admin"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4AF37] hover:bg-[#E5C158] text-[#1A120B] text-xs font-mono font-bold uppercase tracking-wider transition shadow-md shrink-0"
          >
            <span>Open Admin Dashboard</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      {/* ── 1. Page Header ────────────────────────────────────────────── */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            SIDZIL ATELIER MEMBER
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            ACCOUNT OVERVIEW
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Review your active order dispatches, saved wishlist pieces, and atelier preferences.
          </p>
        </div>

        <Link
          href="/shop"
          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold tracking-wider uppercase text-[#6B4633] hover:text-[#35221A] transition self-start sm:self-auto group"
        >
          <span>Explore New Drop</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
        </Link>
      </div>

      {/* ── 2. Account Summary Cards ──────────────────────────────────── */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <StatCard
          label="Orders"
          value={stats.totalOrders}
          subtext="Total lifetime orders"
          icon={<Package className="w-5 h-5" />}
          href="/account/orders"
        />

        <StatCard
          label="Pending"
          value={stats.pendingOrders}
          subtext="In dispatch or processing"
          icon={<Clock className="w-5 h-5 text-[#9E6D52]" />}
          href="/account/orders?status=PENDING"
        />

        <StatCard
          label="Delivered"
          value={stats.deliveredOrders}
          subtext="Successfully received"
          icon={<CheckCircle2 className="w-5 h-5 text-[#1E562A]" />}
          href="/account/orders?status=DELIVERED"
        />

        <StatCard
          label="Wishlist"
          value={stats.wishlistCount}
          subtext="Saved pieces"
          icon={<Heart className="w-5 h-5 text-[#B89F87]" />}
          href="/account/wishlist"
        />
      </div>

      {/* ── 3. Recent Orders ─────────────────────────────────────────── */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Package className="w-4 h-4 text-[#6B4633]" />
            <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              RECENT ORDERS
            </h3>
          </div>

          {data.recentOrders.length > 0 && (
            <Link
              href="/account/orders"
              className="text-xs font-mono font-semibold text-[#6B4633] hover:text-[#35221A] hover:underline"
            >
              View all orders ({stats.totalOrders}) →
            </Link>
          )}
        </div>

        {data.recentOrders.length === 0 ? (
          <EmptyState
            icon={<Package className="w-6 h-6 stroke-[1.5]" />}
            title="No orders yet"
            description="Your next favorite piece is waiting. Explore our heavyweight French terry and luxury streetwear cuts."
            actionText="Start Shopping"
            actionHref="/shop"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {data.recentOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        )}
      </div>

      {/* ── 4. Saved Wishlist Pieces & Quick Delivery Snippet ───────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Wishlist Snippet (8 cols) */}
        <div className="lg:col-span-8 p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Heart className="w-4 h-4 text-[#6B4633]" />
                <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                  SAVED PIECES
                </h3>
              </div>
              <Link
                href="/account/wishlist"
                className="text-xs font-mono font-semibold text-[#6B4633] hover:text-[#35221A] hover:underline"
              >
                View wishlist ({stats.wishlistCount}) →
              </Link>
            </div>

            {data.recentWishlist.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8C7B70]">
                Save pieces you love and find them here later.
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
                {data.recentWishlist.map((item) => (
                  <Link
                    key={item.id}
                    href={`/products/${item.slug}`}
                    className="group block"
                  >
                    <div className="relative aspect-[3/4] rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] overflow-hidden mb-2">
                      {item.imageUrl ? (
                        <Image
                          src={item.imageUrl}
                          alt={item.name}
                          fill
                          sizes="(max-width: 640px) 50vw, 25vw"
                          unoptimized={item.imageUrl.startsWith("data:") || item.imageUrl.startsWith("blob:")}
                          className="object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#B89F87] font-mono text-[10px]">
                          SIDZIL
                        </div>
                      )}
                      {!item.inStock && (
                        <span className="absolute bottom-1 left-1 right-1 text-center bg-black/75 text-white text-[8px] font-mono font-bold uppercase py-0.5 rounded">
                          Unavailable
                        </span>
                      )}
                    </div>
                    <h4 className="text-xs font-bold text-[#35221A] truncate group-hover:text-[#6B4633] transition">
                      {item.name}
                    </h4>
                    <span className="text-xs font-mono font-bold text-[#4B2F23]">
                      ₹{item.price.toLocaleString("en-IN")}
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Saved Delivery Address Snippet (4 cols) */}
        <div className="lg:col-span-4 p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] flex flex-col justify-between shadow-xs">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#6B4633]" />
                <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
                  PRIMARY ADDRESS
                </h3>
              </div>
              <Link
                href="/account/addresses"
                className="text-xs font-mono font-semibold text-[#6B4633] hover:text-[#35221A] hover:underline"
              >
                Manage →
              </Link>
            </div>

            {defaultAddress ? (
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#35221A]">
                    {defaultAddress.fullName}
                  </span>
                  {defaultAddress.isDefault && (
                    <span className="px-2 py-0.5 rounded-full bg-[#FAF1D6] text-[#7A5B0B] text-[9px] font-mono font-bold uppercase">
                      Default
                    </span>
                  )}
                </div>
                <p className="text-[#6B4633] font-mono text-[11px]">
                  {defaultAddress.phone}
                </p>
                <p className="text-[#4B2F23] pt-1">
                  {defaultAddress.addressLine1}
                </p>
                {defaultAddress.addressLine2 && (
                  <p className="text-[#4B2F23]">{defaultAddress.addressLine2}</p>
                )}
                <p className="text-[#4B2F23]">
                  {defaultAddress.city}, {defaultAddress.state} — {defaultAddress.postalCode}
                </p>
                <p className="text-[#8C7B70]">{defaultAddress.country}</p>
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-[#8C7B70]">
                No delivery address saved yet.
                <div className="mt-3">
                  <Link
                    href="/account/addresses"
                    className="inline-block px-4 py-2 rounded-full bg-[#FAF9F6] hover:bg-[#35221A] text-[#35221A] hover:text-white border border-[#D3C4AC] font-mono font-bold text-[10px] uppercase transition"
                  >
                    Add Address
                  </Link>
                </div>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-[#F1E5D5] flex items-center justify-between text-xs text-[#8C7B70]">
            <span className="font-mono text-[10px] tracking-wider uppercase">
              SIDZIL Concierge Support
            </span>
            <Link
              href="/account/support"
              className="text-[#6B4633] font-semibold hover:underline"
            >
              Need help?
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
