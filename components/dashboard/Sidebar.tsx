"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Heart,
  ShoppingBag,
  MapPin,
  CreditCard,
  Star,
  Bell,
  User,
  ShieldCheck,
  HelpCircle,
  LogOut,
  ExternalLink,
  ArrowRight,
} from "lucide-react";
import { SidzilIcon } from "@/components/Logo";
import UserAvatar from "./UserAvatar";

interface SidebarProps {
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

export default function Sidebar({
  user,
  onLogout,
  unreadCount = 0,
  wishlistCount = 0,
  cartCount = 0,
}: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    { label: "Overview", href: "/account", icon: LayoutDashboard },
    { label: "Orders", href: "/account/orders", icon: Package },
    { label: "Wishlist", href: "/account/wishlist", icon: Heart, badge: wishlistCount },
    { label: "Cart", href: "/account/cart", icon: ShoppingBag, badge: cartCount },
    { label: "Addresses", href: "/account/addresses", icon: MapPin },
    { label: "Payments", href: "/account/payments", icon: CreditCard },
    { label: "Reviews", href: "/account/reviews", icon: Star },
    { label: "Notifications", href: "/account/notifications", icon: Bell, badge: unreadCount },
    { label: "Profile", href: "/account/profile", icon: User },
    { label: "Security", href: "/account/security", icon: ShieldCheck },
    { label: "Help & Support", href: "/account/support", icon: HelpCircle },
  ];

  const isAdmin = user.role === "ADMIN" || user.role === "SUPER_ADMIN";

  return (
    <aside className="w-64 xl:w-72 bg-[#FAF9F6] border-r border-[#E7D6C1] flex flex-col justify-between h-screen sticky top-0 shrink-0 select-none overflow-y-auto scrollbar-none z-30">
      {/* Brand Header */}
      <div>
        <div className="p-6 border-b border-[#E7D6C1] flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 group">
            <SidzilIcon className="w-7 h-7 text-[#35221A] transition-transform group-hover:scale-105" />
            <div className="flex flex-col leading-none">
              <span className="font-display text-lg font-black tracking-widest text-[#35221A] uppercase">
                SIDZIL
              </span>
              <span className="text-[7.5px] font-mono tracking-[0.3em] uppercase text-[#6B4633] mt-0.5">
                MY ATELIER
              </span>
            </div>
          </Link>

          <Link
            href="/"
            className="p-1.5 rounded-lg text-[#8C7B70] hover:text-[#35221A] hover:bg-[#EFE5D8] transition"
            title="Return to Storefront"
          >
            <ExternalLink className="w-4 h-4" />
          </Link>
        </div>

        {/* Admin Quick Switcher Card */}
        {isAdmin && (
          <div className="mx-4 mt-3 mb-2 p-3.5 rounded-xl bg-[#2A1B14] text-white border border-[#D4AF37]/40 shadow-md">
            <div className="flex items-center gap-2 mb-1">
              <ShieldCheck className="w-4 h-4 text-[#D4AF37]" />
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#D4AF37] font-bold">
                Administrator Access
              </span>
            </div>
            <p className="text-[11px] text-[#FAF9F6]/80 leading-snug mb-2.5">
              Switch from Atelier preview to the master Admin Dashboard.
            </p>
            <Link
              href="/admin"
              className="flex items-center justify-center gap-2 w-full py-2 px-3 rounded-lg text-xs font-mono font-bold tracking-wider uppercase text-[#1A120B] bg-[#D4AF37] hover:bg-[#E5C158] transition shadow"
            >
              <span>Go to Admin Console</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        )}

        {/* Navigation links */}
        <nav className="p-4 space-y-1" aria-label="Dashboard navigation">
          {navItems.map((item) => {
            const isActive =
              item.href === "/account"
                ? pathname === "/account"
                : pathname.startsWith(item.href);

            const IconComponent = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`relative flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-mono font-medium tracking-wider uppercase transition-all duration-200 group ${
                  isActive
                    ? "bg-[#35221A] text-[#FAF9F6] shadow-sm"
                    : "text-[#4B2F23] hover:bg-[#EFE5D8] hover:text-[#2B1B14]"
                }`}
              >
                <div className="flex items-center gap-3">
                  <IconComponent
                    className={`w-4 h-4 transition-colors ${
                      isActive ? "text-[#D4AF37]" : "text-[#6B4633] group-hover:text-[#35221A]"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold ${
                      isActive
                        ? "bg-[#D4AF37] text-[#35221A]"
                        : "bg-[#E7D6C1] text-[#4B2F23]"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}

                {isActive && (
                  <div className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-[#D4AF37]" />
                )}
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              href="/admin"
              className="flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-mono font-bold tracking-wider uppercase text-[#7A5B0B] bg-[#FAF1D6] hover:bg-[#F5E6BF] border border-[#E8D497] transition mt-2"
            >
              <ShieldCheck className="w-4 h-4 text-[#7A5B0B]" />
              <span>Admin Console</span>
            </Link>
          )}
        </nav>
      </div>

      {/* Bottom Profile Mini-Card & Logout */}
      <div className="p-4 border-t border-[#E7D6C1] bg-[#FAF5EE]">
        <div className="flex items-center gap-3 mb-3 p-2 rounded-xl bg-white border border-[#E7D6C1] shadow-xs">
          <UserAvatar
            src={user.avatar}
            name={user.name}
            size="sm"
          />
          <div className="flex-1 min-w-0">
            <h4 className="text-xs font-bold text-[#35221A] truncate font-serif">
              {user.name || "SIDZIL Member"}
            </h4>
            <p className="text-[10px] text-[#8C7B70] truncate font-mono">
              {user.email}
            </p>
          </div>
        </div>

        <button
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl border border-[#D3C4AC] hover:border-[#991B1B] text-[#6B4633] hover:text-[#991B1B] hover:bg-white text-xs font-mono font-bold tracking-wider uppercase transition active:scale-95"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out</span>
        </button>
      </div>
    </aside>
  );
}
