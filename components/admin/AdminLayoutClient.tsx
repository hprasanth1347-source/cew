"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Boxes,
  FolderTree,
  Tag,
  Star,
  BarChart3,
  Settings,
  ExternalLink,
  ShieldCheck,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Truck,
  Sparkles,
  RotateCcw,
  Users,
  Mail,
  FileText,
} from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

interface AdminLayoutClientProps {
  user: {
    id: string;
    email: string;
    name: string | null;
    role: string;
  };
  children: React.ReactNode;
}

export default function AdminLayoutClient({ user, children }: AdminLayoutClientProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { logout } = useAuth();
  const { success } = useToast();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Products", href: "/admin/products", icon: Package },
    { label: "Orders", href: "/admin/orders", icon: ShoppingBag },
    { label: "Shipments", href: "/admin/shipments", icon: Truck },
    { label: "Returns", href: "/admin/returns", icon: RotateCcw },
    { label: "Inventory", href: "/admin/inventory", icon: Boxes },
    { label: "Categories", href: "/admin/categories", icon: FolderTree },
    { label: "Collections", href: "/admin/collections", icon: Sparkles },
    { label: "Coupons", href: "/admin/coupons", icon: Tag },
    { label: "Reviews", href: "/admin/reviews", icon: Star },
    { label: "Customers", href: "/admin/users", icon: Users },
    { label: "Inquiries", href: "/admin/messages", icon: Mail },
    { label: "Analytics", href: "/admin/analytics", icon: BarChart3 },
    { label: "Audit Logs", href: "/admin/audit", icon: FileText },
    { label: "Settings", href: "/admin/settings", icon: Settings },
    { label: "Security & 2FA", href: "/admin/security", icon: ShieldCheck },
  ];

  const handleLogout = async () => {
    await logout();
    success("Logged out from admin console");
    router.push("/login");
  };

  const isLinkActive = (href: string) => {
    if (href === "/admin") {
      return pathname === "/admin";
    }
    return pathname.startsWith(href);
  };

  const currentNav = navItems.find((item) => isLinkActive(item.href)) || {
    label: "Admin Console",
    icon: ShieldCheck,
  };
  const CurrentIcon = currentNav.icon;

  const sidebarContent = (
    <div className="flex flex-col justify-between h-full p-5">
      <div>
        {/* Brand Header */}
        <div className="pb-6 border-b border-[#4B2F23]/80 mb-6">
          <div className="flex items-center justify-between">
            <Logo variant="light" showTagline={false} className="mb-1" />
            <button
              onClick={() => setMobileOpen(false)}
              className="lg:hidden text-[#E7D6C1] hover:text-white p-1"
              aria-label="Close admin menu"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex items-center gap-2 mt-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="text-[10px] font-mono tracking-widest uppercase text-[#D4AF37] font-bold">
              SIDZIL CONTROL SYSTEM
            </span>
          </div>
        </div>

        {/* Navigation Links */}
        <nav className="space-y-1 text-xs font-semibold">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = isLinkActive(item.href);

            return (
              <Link
                key={item.label}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-lg transition-all duration-200 group ${
                  active
                    ? "bg-[#4B2F23] text-[#FAF9F6] font-bold border-l-4 border-[#D4AF37] shadow-sm"
                    : "text-[#E7D6C1]/85 hover:text-[#FAF9F6] hover:bg-[#4B2F23]/60"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 transition-colors ${
                      active ? "text-[#D4AF37]" : "text-[#B89F87] group-hover:text-[#E7D6C1]"
                    }`}
                  />
                  <span>{item.label}</span>
                </div>
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                )}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Footer Profile & Actions */}
      <div className="pt-6 border-t border-[#4B2F23]/80 flex flex-col gap-3">
        <div className="flex items-center gap-3 px-1">
          <div className="w-9 h-9 rounded-full bg-[#D4AF37] text-[#35221A] flex items-center justify-center font-bold text-xs shadow-sm">
            {user.name ? user.name.slice(0, 1).toUpperCase() : "A"}
          </div>
          <div className="flex flex-col text-xs overflow-hidden">
            <span className="font-bold text-[#FAF9F6] truncate">{user.name || "Administrator"}</span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[9px] font-mono font-bold tracking-wider uppercase px-1.5 py-0.2 rounded bg-[#D4AF37]/20 text-[#D4AF37] border border-[#D4AF37]/40">
                {user.role}
              </span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 mt-1">
          <Link
            href="/"
            target="_blank"
            className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#E7D6C1] hover:text-white px-2.5 py-2 rounded-lg bg-[#4B2F23]/70 hover:bg-[#4B2F23] transition"
          >
            <span>Live Store</span>
            <ExternalLink className="w-3 h-3 text-[#D4AF37]" />
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-rose-300 hover:text-rose-100 px-2.5 py-2 rounded-lg bg-rose-950/30 hover:bg-rose-900/50 border border-rose-900/40 transition"
          >
            <LogOut className="w-3 h-3" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F0E6] flex text-[#2B1B14]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 bg-[#35221A] text-[#FAF9F6] flex-col border-r border-[#4B2F23] flex-shrink-0 min-h-screen sticky top-0 h-screen overflow-y-auto">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Backdrop & Sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#35221A] text-[#FAF9F6] flex flex-col h-full z-10 shadow-2xl overflow-y-auto">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 min-h-screen">
        {/* Top Navbar */}
        <header className="bg-[#FAF9F6] border-b border-[#E7D6C1] py-3.5 px-4 sm:px-8 flex items-center justify-between shadow-sm sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg text-[#35221A] hover:bg-[#F7F0E6] border border-[#E7D6C1]"
              aria-label="Open admin sidebar menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-md bg-[#F7F0E6] text-[#4B2F23] hidden sm:flex">
                <CurrentIcon className="w-4 h-4" />
              </div>
              <div className="flex items-center gap-1.5 text-xs">
                <span className="font-mono text-[#8C7B70] uppercase tracking-wider hidden md:inline">
                  Admin
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-[#B89F87] hidden md:inline" />
                <span className="font-serif font-bold text-[#35221A] text-sm uppercase tracking-wide">
                  {currentNav.label}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B4633] hover:text-[#35221A] px-3 py-1.5 rounded-full border border-[#E7D6C1] hover:bg-[#F7F0E6] transition"
            >
              <span>View Storefront</span>
              <ExternalLink className="w-3 h-3" />
            </Link>

            <span className="bg-emerald-100 text-emerald-800 font-mono font-bold text-[10px] px-2.5 py-1 rounded-full border border-emerald-300 hidden sm:inline-block">
              LIVE SYSTEM
            </span>

            <button
              onClick={handleLogout}
              className="sm:hidden p-1.5 text-stone-500 hover:text-red-700"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Content Container */}
        <div className="p-4 sm:p-6 lg:p-8 flex-1">{children}</div>
      </main>
    </div>
  );
}
