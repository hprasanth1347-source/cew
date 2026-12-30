"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Menu,
  X,
  Home,
  Package,
  Heart,
  ShoppingBag,
  User,
  LayoutDashboard,
  MapPin,
  CreditCard,
  Star,
  Bell,
  ShieldCheck,
  HelpCircle,
  LogOut,
  Store,
  ArrowRight,
} from "lucide-react";
import { SidzilIcon } from "@/components/Logo";
import UserAvatar from "./UserAvatar";
import { useCart } from "@/context/CartContext";

interface MobileNavProps {
  user: {
    id: string;
    name: string | null;
    email: string;
    avatar?: string | null;
    role?: string;
  };
  onLogout: () => void;
  unreadCount?: number;
  wishlistCount?: number;
  cartCount?: number;
}

export default function MobileNav({
  user,
  onLogout,
  unreadCount = 0,
  wishlistCount = 0,
  cartCount = 0,
}: MobileNavProps) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const { openCart } = useCart();

  const bottomNavItems = [
    { label: "Store", href: "/", icon: Home },
    { label: "Orders", href: "/account/orders", icon: Package },
    { label: "Wishlist", href: "/account/wishlist", icon: Heart, badge: wishlistCount },
    { label: "Cart", href: "/account/cart", icon: ShoppingBag, badge: cartCount },
    { label: "Profile", href: "/account/profile", icon: User },
  ];

  const drawerNavItems = [
    { label: "Overview", href: "/account", icon: LayoutDashboard },
    { label: "My Orders", href: "/account/orders", icon: Package },
    { label: "Wishlist", href: "/account/wishlist", icon: Heart, badge: wishlistCount },
    { label: "Shopping Bag", href: "/account/cart", icon: ShoppingBag, badge: cartCount },
    { label: "Saved Addresses", href: "/account/addresses", icon: MapPin },
    { label: "Payment Methods", href: "/account/payments", icon: CreditCard },
    { label: "My Reviews", href: "/account/reviews", icon: Star },
    { label: "Notifications", href: "/account/notifications", icon: Bell, badge: unreadCount },
    { label: "Profile & Avatar", href: "/account/profile", icon: User },
    { label: "Security & Privacy", href: "/account/security", icon: ShieldCheck },
    { label: "Help & Concierge", href: "/account/support", icon: HelpCircle },
  ];

  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";

  return (
    <>
      {/* Mobile Top Header (Small screens only) */}
      <div className="lg:hidden sticky top-0 z-40 bg-[#FAF9F6] border-b border-[#E7D6C1] px-4 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {/* Hamburger Menu */}
          <button
            onClick={() => setDrawerOpen(true)}
            className="w-11 h-11 -ml-2 rounded-full flex items-center justify-center text-[#35221A] hover:bg-black/5 active:scale-95 transition"
            aria-label="Open navigation drawer"
          >
            <Menu className="w-5 h-5" />
          </button>

          <Link href="/account" className="inline-flex items-center gap-2">
            <SidzilIcon className="w-6 h-6 text-[#35221A]" />
            <span className="font-display text-base font-black tracking-widest text-[#35221A] uppercase">
              SIDZIL
            </span>
          </Link>
        </div>

        <div className="flex items-center gap-1.5">
          {isAdmin && (
            <Link
              href="/admin"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#D4AF37] text-[#1A120B] text-[10px] font-mono font-bold uppercase tracking-wider shadow-xs"
            >
              <ShieldCheck className="w-3 h-3" />
              <span>Admin</span>
            </Link>
          )}

          <Link
            href="/account/notifications"
            className="relative w-10 h-10 rounded-full flex items-center justify-center text-[#35221A] hover:bg-black/5 transition"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5" />
            {unreadCount > 0 && (
              <span className="absolute top-2 right-2 w-3.5 h-3.5 rounded-full bg-[#D4AF37] text-[#35221A] text-[8px] font-mono font-bold flex items-center justify-center ring-2 ring-white">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          <Link href="/account/profile" className="p-1">
            <UserAvatar src={user.avatar} name={user.name} size="xs" />
          </Link>
        </div>
      </div>

      {/* Slide-out Mobile Navigation Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex lg:hidden animate-in fade-in duration-200"
          onClick={() => setDrawerOpen(false)}
        >
          <div
            className="w-[85%] max-w-sm bg-[#FAF9F6] h-full shadow-2xl flex flex-col justify-between overflow-y-auto animate-in slide-in-from-left duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div>
              <div className="p-5 border-b border-[#E7D6C1] flex items-center justify-between bg-[#F7F0E6]">
                <div className="flex items-center gap-3">
                  <UserAvatar src={user.avatar} name={user.name} size="sm" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-bold font-serif text-[#35221A] truncate">
                      {user.name || "SIDZIL Member"}
                    </h3>
                    <p className="text-[10px] font-mono text-[#8C7B70] truncate">
                      {user.email}
                    </p>
                  </div>
                </div>

                <button
                  onClick={() => setDrawerOpen(false)}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#8C7B70] hover:text-[#35221A] hover:bg-black/5 transition"
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Drawer Links */}
              <nav className="p-4 space-y-1" aria-label="Mobile Drawer Navigation">
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-bold tracking-wider uppercase text-[#1A120B] bg-[#D4AF37] hover:bg-[#E5C158] transition min-h-[44px] mb-2.5 shadow"
                  >
                    <div className="flex items-center gap-3">
                      <ShieldCheck className="w-4 h-4 text-[#1A120B]" />
                      <span>Admin Dashboard</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#1A120B]" />
                  </Link>
                )}
                {drawerNavItems.map((item) => {
                  const isActive =
                    item.href === "/account"
                      ? pathname === "/account"
                      : pathname.startsWith(item.href);
                  const IconComponent = item.icon;

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setDrawerOpen(false)}
                      className={`flex items-center justify-between px-4 py-3 rounded-xl text-xs font-mono font-medium tracking-wider uppercase transition min-h-[44px] ${
                        isActive
                          ? "bg-[#35221A] text-[#FAF9F6] shadow-sm"
                          : "text-[#4B2F23] hover:bg-[#EFE5D8]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <IconComponent
                          className={`w-4 h-4 ${
                            isActive ? "text-[#D4AF37]" : "text-[#6B4633]"
                          }`}
                        />
                        <span>{item.label}</span>
                      </div>

                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive
                              ? "bg-[#D4AF37] text-[#35221A]"
                              : "bg-[#E7D6C1] text-[#4B2F23]"
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setDrawerOpen(false)}
                    className="flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-mono font-bold tracking-wider uppercase text-[#7A5B0B] bg-[#FAF1D6] border border-[#E8D497] min-h-[44px] mt-2"
                  >
                    <ShieldCheck className="w-4 h-4 text-[#7A5B0B]" />
                    <span>Admin Panel</span>
                  </Link>
                )}

                <Link
                  href="/"
                  onClick={() => setDrawerOpen(false)}
                  className="flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-mono font-semibold tracking-wider uppercase text-[#6B4633] hover:bg-[#EFE5D8] min-h-[44px] mt-2 border-t border-[#E7D6C1] pt-3"
                >
                  <Store className="w-4 h-4" />
                  <span>Return to Public Store</span>
                </Link>
              </nav>
            </div>

            {/* Logout button at bottom of drawer */}
            <div className="p-4 border-t border-[#E7D6C1] bg-[#F7F0E6]">
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  onLogout();
                }}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border border-[#D3C4AC] text-[#991B1B] hover:bg-white text-xs font-mono font-bold tracking-wider uppercase transition min-h-[44px]"
              >
                <LogOut className="w-4 h-4" />
                <span>Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fixed Mobile Bottom Navigation Bar (44px+ touch targets) */}
      <nav
        aria-label="Mobile bottom navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-md border-t border-[#E7D6C1] pb-safe px-2 shadow-lg"
      >
        <div className="grid grid-cols-5 h-16 items-center">
          {bottomNavItems.map((item) => {
            const isActive =
              item.href === "/"
                ? false
                : item.href === "/account"
                ? pathname === "/account"
                : pathname.startsWith(item.href);

            const IconComponent = item.icon;

            const isCart = item.label === "Cart";

            if (isCart) {
              return (
                <button
                  key={item.label}
                  onClick={openCart}
                  className="relative flex flex-col items-center justify-center h-full min-h-[44px] text-[#4B2F23] active:scale-95 transition"
                  aria-label="Shopping bag"
                >
                  <div className="relative">
                    <IconComponent className="w-5 h-5 stroke-[1.6]" />
                    {item.badge !== undefined && item.badge > 0 && (
                      <span className="absolute -top-1 -right-2 bg-[#6B4633] text-[#FAF9F6] text-[8px] font-mono font-bold w-4 h-4 rounded-full flex items-center justify-center">
                        {item.badge > 9 ? "9+" : item.badge}
                      </span>
                    )}
                  </div>
                  <span className="text-[10px] font-mono tracking-wider mt-1 uppercase">
                    {item.label}
                  </span>
                </button>
              );
            }

            return (
              <Link
                key={item.label}
                href={item.href}
                className={`relative flex flex-col items-center justify-center h-full min-h-[44px] transition active:scale-95 ${
                  isActive ? "text-[#35221A] font-bold" : "text-[#8C7B70]"
                }`}
              >
                <div className="relative">
                  <IconComponent
                    className={`w-5 h-5 transition-transform ${
                      isActive ? "stroke-[2.2] scale-110 text-[#35221A]" : "stroke-[1.6]"
                    }`}
                  />
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="absolute -top-1 -right-2 bg-[#D4AF37] text-[#35221A] text-[8px] font-mono font-bold w-4 h-4 rounded-full flex items-center justify-center">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                </div>
                <span
                  className={`text-[10px] font-mono tracking-wider mt-1 uppercase ${
                    isActive ? "font-bold text-[#35221A]" : ""
                  }`}
                >
                  {item.label}
                </span>
                {isActive && (
                  <span className="absolute bottom-1 w-4 h-0.5 rounded-full bg-[#D4AF37]" />
                )}
              </Link>
            );
          })}
        </div>
      </nav>
    </>
  );
}
