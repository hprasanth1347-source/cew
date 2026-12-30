"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import Sidebar from "./Sidebar";
import DashboardHeader from "./DashboardHeader";
import MobileNav from "./MobileNav";
import { OverviewSkeleton } from "./LoadingSkeleton";

interface DashboardUser {
  id: string;
  name: string | null;
  email: string;
  avatar?: string | null;
  role?: string;
}

interface DashboardStats {
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  cancelledOrders: number;
  wishlistCount: number;
  cartCount: number;
  unreadNotificationsCount: number;
}

interface DashboardContextType {
  user: DashboardUser | null;
  stats: DashboardStats;
  refreshDashboard: () => Promise<void>;
  loading: boolean;
}

const DashboardContext = createContext<DashboardContextType | null>(null);

export function useDashboard() {
  const ctx = useContext(DashboardContext);
  if (!ctx) {
    throw new Error("useDashboard must be used within DashboardLayout");
  }
  return ctx;
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, loading: authLoading, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const [dashboardData, setDashboardData] = useState<{
    user: DashboardUser;
    stats: DashboardStats;
  } | null>(null);
  const [dataLoading, setDataLoading] = useState(true);

  // Authentication guard: redirect to login if not logged in
  useEffect(() => {
    if (!authLoading && !user) {
      const callback = encodeURIComponent(pathname || "/account");
      router.push(`/login?callbackUrl=${callback}`);
    }
  }, [user, authLoading, pathname, router]);

  const fetchDashboardData = async () => {
    try {
      const res = await fetch("/api/me");
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setDashboardData(json.data);
        }
      }
    } catch (err) {
      console.error("Dashboard overview fetch error:", err);
    } finally {
      setDataLoading(false);
    }
  };

  useEffect(() => {
    if (user) {
      fetchDashboardData();
    }
  }, [user]);

  const currentUser = dashboardData?.user || user;
  if (authLoading || !currentUser) {
    return (
      <div className="min-h-screen bg-[#FAF9F6] p-8 max-w-6xl mx-auto flex flex-col justify-center">
        <OverviewSkeleton />
      </div>
    );
  }
  const currentStats = dashboardData?.stats || {
    totalOrders: 0,
    pendingOrders: 0,
    deliveredOrders: 0,
    cancelledOrders: 0,
    wishlistCount: 0,
    cartCount: 0,
    unreadNotificationsCount: 0,
  };

  return (
    <DashboardContext.Provider
      value={{
        user: currentUser,
        stats: currentStats,
        refreshDashboard: fetchDashboardData,
        loading: dataLoading,
      }}
    >
      <div className="min-h-screen bg-[#FAF9F6] flex flex-col lg:flex-row text-[#2B1B14]">
        {/* Desktop Left Sidebar */}
        <div className="hidden lg:block">
          <Sidebar
            user={currentUser}
            onLogout={logout}
            unreadCount={currentStats.unreadNotificationsCount}
            wishlistCount={currentStats.wishlistCount}
            cartCount={currentStats.cartCount}
          />
        </div>

        {/* Mobile Top Header & Bottom Nav (hidden on lg) */}
        <MobileNav
          user={currentUser}
          onLogout={logout}
          unreadCount={currentStats.unreadNotificationsCount}
          wishlistCount={currentStats.wishlistCount}
          cartCount={currentStats.cartCount}
        />

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col min-w-0">
          {/* Desktop-only top header with search */}
          <DashboardHeader
            user={currentUser}
            unreadNotificationsCount={currentStats.unreadNotificationsCount}
          />

          <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-28 lg:pb-12 max-w-7xl w-full mx-auto">
            {children}
          </main>
        </div>
      </div>
    </DashboardContext.Provider>
  );
}
