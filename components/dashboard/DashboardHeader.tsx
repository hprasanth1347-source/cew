"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import {
  Search,
  Bell,
  ShoppingBag,
  X,
  Package,
  Heart,
  Store,
  ChevronRight,
  ShieldCheck,
} from "lucide-react";
import UserAvatar from "./UserAvatar";
import { useCart } from "@/context/CartContext";

interface DashboardHeaderProps {
  user: {
    id: string;
    name: string | null;
    email: string;
    avatar?: string | null;
    role?: string;
  };
  unreadNotificationsCount?: number;
}

export default function DashboardHeader({
  user,
  unreadNotificationsCount = 0,
}: DashboardHeaderProps) {
  const { openCart, itemCount: cartCount } = useCart();

  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<{
    orders: Array<{ id: string; orderNumber: string; total: number; status: string }>;
    wishlist: Array<{ id: string; slug: string; name: string; price: number }>;
    notifications: Array<{ id: string; title: string; message: string }>;
  } | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const searchContainerRef = useRef<HTMLDivElement>(null);

  // Time-based luxury greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  const displayName = user.name ? user.name.split(" ")[0] : "Storyteller";

  // Debounced server search
  useEffect(() => {
    if (!query.trim() || query.length < 2) {
      setResults(null);
      setIsSearching(false);
      return;
    }

    const timer = setTimeout(async () => {
      setIsSearching(true);
      try {
        const res = await fetch(`/api/me/search?q=${encodeURIComponent(query.trim())}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setResults(data.data);
          }
        }
      } catch (err) {
        console.error("Search fetch error:", err);
      } finally {
        setIsSearching(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  // Click outside to close search dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <header className="hidden lg:block sticky top-0 z-20 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#E7D6C1] px-4 sm:px-8 py-4 transition-all">
      <div className="flex items-center justify-between gap-4">
        {/* Left: Greeting */}
        <div className="min-w-0">
          <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#6B4633] font-semibold block">
            {getGreeting()},
          </span>
          <h1 className="text-xl sm:text-2xl font-black font-serif text-[#35221A] truncate tracking-tight">
            {displayName}
          </h1>
          <p className="text-xs text-[#8C7B70] hidden sm:block font-sans mt-0.5">
            Here&apos;s what&apos;s happening with your SIDZIL account.
          </p>
        </div>

        {/* Right: Search, Notifications, Cart, Profile */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Server Search Box */}
          <div ref={searchContainerRef} className="relative">
            <div className="relative flex items-center">
              <input
                type="text"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search orders, wishlist..."
                className="w-36 sm:w-60 md:w-72 pl-9 pr-8 py-2 text-xs font-mono bg-white border border-[#D3C4AC] rounded-full text-[#35221A] placeholder-[#8C7B70] focus:outline-none focus:border-[#6B4633] shadow-xs transition-all"
              />
              <Search className="absolute left-3 w-3.5 h-3.5 text-[#8C7B70] pointer-events-none" />
              {query && (
                <button
                  onClick={() => {
                    setQuery("");
                    setResults(null);
                    setSearchOpen(false);
                  }}
                  className="absolute right-2.5 p-0.5 text-[#8C7B70] hover:text-[#35221A]"
                  aria-label="Clear search"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Instant Search Dropdown */}
            {searchOpen && query.length >= 2 && (
              <div className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white border border-[#D3C4AC] rounded-2xl shadow-xl overflow-hidden p-3 space-y-3 z-50 animate-in fade-in duration-150">
                {isSearching ? (
                  <div className="py-6 text-center text-xs font-mono text-[#8C7B70]">
                    Searching your SIDZIL records...
                  </div>
                ) : results &&
                  (results.orders.length > 0 ||
                    results.wishlist.length > 0 ||
                    results.notifications.length > 0) ? (
                  <div className="max-h-80 overflow-y-auto space-y-3 scrollbar-none text-xs">
                    {/* Orders Match */}
                    {results.orders.length > 0 && (
                      <div>
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[#6B4633] font-bold px-2 mb-1">
                          Orders ({results.orders.length})
                        </div>
                        {results.orders.map((o) => (
                          <Link
                            key={o.id}
                            href={`/account/orders/${o.id}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between p-2 rounded-xl hover:bg-[#FAF9F6] transition group"
                          >
                            <div className="flex items-center gap-2">
                              <Package className="w-4 h-4 text-[#6B4633]" />
                              <div>
                                <span className="font-mono font-bold text-[#35221A] block">
                                  #{o.orderNumber}
                                </span>
                                <span className="text-[10px] text-[#8C7B70]">
                                  ₹{o.total.toLocaleString("en-IN")} · {o.status}
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#8C7B70] group-hover:text-[#35221A]" />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Wishlist Match */}
                    {results.wishlist.length > 0 && (
                      <div className="border-t border-[#F1E5D5] pt-2">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[#6B4633] font-bold px-2 mb-1">
                          Wishlist ({results.wishlist.length})
                        </div>
                        {results.wishlist.map((w) => (
                          <Link
                            key={w.id}
                            href={`/products/${w.slug}`}
                            onClick={() => setSearchOpen(false)}
                            className="flex items-center justify-between p-2 rounded-xl hover:bg-[#FAF9F6] transition group"
                          >
                            <div className="flex items-center gap-2">
                              <Heart className="w-4 h-4 text-[#6B4633]" />
                              <div>
                                <span className="font-bold text-[#35221A] block truncate max-w-[180px]">
                                  {w.name}
                                </span>
                                <span className="text-[10px] font-mono text-[#8C7B70]">
                                  ₹{w.price.toLocaleString("en-IN")}
                                </span>
                              </div>
                            </div>
                            <ChevronRight className="w-4 h-4 text-[#8C7B70] group-hover:text-[#35221A]" />
                          </Link>
                        ))}
                      </div>
                    )}

                    {/* Notifications Match */}
                    {results.notifications.length > 0 && (
                      <div className="border-t border-[#F1E5D5] pt-2">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-[#6B4633] font-bold px-2 mb-1">
                          Notifications ({results.notifications.length})
                        </div>
                        {results.notifications.map((n) => (
                          <Link
                            key={n.id}
                            href="/account/notifications"
                            onClick={() => setSearchOpen(false)}
                            className="block p-2 rounded-xl hover:bg-[#FAF9F6] transition"
                          >
                            <span className="font-bold text-[#35221A] block truncate">
                              {n.title}
                            </span>
                            <span className="text-[10px] text-[#8C7B70] line-clamp-1">
                              {n.message}
                            </span>
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="py-6 text-center text-xs text-[#8C7B70]">
                    No matching records found for &ldquo;{query}&rdquo;
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Admin Dashboard Switcher (prominent for admin users) */}
          {(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
            <Link
              href="/admin"
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#D4AF37] hover:bg-[#bfa032] text-[#1A120B] text-xs font-mono font-bold tracking-wider uppercase transition shadow-sm"
              title="Switch to Admin Dashboard"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin Dashboard</span>
            </Link>
          )}

          {/* Storefront Link (Quick return) */}
          <Link
            href="/"
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FAF5EE] border border-[#E7D6C1] text-[#4B2F23] hover:text-[#2B1B14] hover:bg-[#EFE5D8] text-xs font-mono font-bold tracking-wider uppercase transition"
            title="Browse Public Store"
          >
            <Store className="w-3.5 h-3.5" />
            <span>Store</span>
          </Link>

          {/* Notifications Bell */}
          <Link
            href="/account/notifications"
            className="relative p-2 rounded-full bg-white border border-[#D3C4AC] text-[#4B2F23] hover:text-[#35221A] hover:border-[#6B4633] transition active:scale-90"
            aria-label="View notifications"
          >
            <Bell className="w-4 h-4 stroke-[1.75]" />
            {unreadNotificationsCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#D4AF37] text-[#35221A] text-[9px] font-mono font-bold flex items-center justify-center ring-2 ring-[#FAF9F6]">
                {unreadNotificationsCount > 9 ? "9+" : unreadNotificationsCount}
              </span>
            )}
          </Link>

          {/* Cart Icon */}
          <button
            onClick={openCart}
            className="relative p-2 rounded-full bg-white border border-[#D3C4AC] text-[#4B2F23] hover:text-[#35221A] hover:border-[#6B4633] transition active:scale-90"
            aria-label="Open cart drawer"
          >
            <ShoppingBag className="w-4 h-4 stroke-[1.75]" />
            {cartCount > 0 && (
              <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#6B4633] text-[#FAF9F6] text-[9px] font-mono font-bold flex items-center justify-center ring-2 ring-[#FAF9F6]">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </button>

          {/* Profile Avatar */}
          <Link
            href="/account/profile"
            className="transition hover:scale-105 active:scale-95"
            aria-label="Manage profile"
          >
            <UserAvatar src={user.avatar} name={user.name} size="sm" />
          </Link>
        </div>
      </div>
    </header>
  );
}
