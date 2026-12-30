"use client";

import React, { useEffect, useState, useCallback } from "react";
import { Bell, CheckCheck } from "lucide-react";
import NotificationItem, { NotificationData } from "@/components/dashboard/NotificationItem";
import EmptyState from "@/components/dashboard/EmptyState";
import { ListSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";
import Pagination from "@/components/dashboard/Pagination";
import { useToast } from "@/context/ToastContext";
import { useDashboard } from "@/components/dashboard/DashboardLayout";

const CATEGORIES = [
  { id: "ALL", label: "All" },
  { id: "ORDER", label: "Orders" },
  { id: "PAYMENTS", label: "Payments" },
  { id: "SHIPPING", label: "Shipping" },
  { id: "OFFERS", label: "Offers" },
  { id: "SECURITY", label: "Security" },
];

export default function CustomerNotificationsPage() {
  const { success, error: toastError } = useToast();
  const { refreshDashboard } = useDashboard();

  const [activeCategory, setActiveCategory] = useState("ALL");
  const [notifications, setNotifications] = useState<NotificationData[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    limit: 15,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchNotifications = useCallback(async (page = 1, cat = activeCategory) => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        page: page.toString(),
        limit: "15",
      });
      if (cat !== "ALL") params.set("category", cat);

      const res = await fetch(`/api/me/notifications?${params.toString()}`);
      if (!res.ok) throw new Error("Failed to load notifications");
      const json = await res.json();
      if (json.success) {
        setNotifications(json.data.notifications || []);
        setUnreadCount(json.data.unreadCount || 0);
        setPagination(json.data.pagination);
      } else {
        throw new Error(json.message || "Failed to load notifications");
      }
    } catch (err: unknown) {
      console.error("Notifications fetch error:", err);
      setError("Unable to load notifications. Please try again.");
    } finally {
      setLoading(false);
    }
  }, [activeCategory]);

  useEffect(() => {
    fetchNotifications(1, activeCategory);
  }, [fetchNotifications, activeCategory]);

  const handleMarkRead = async (id: string) => {
    try {
      const res = await fetch(`/api/me/notifications/${id}/read`, {
        method: "PATCH",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((c) => Math.max(0, c - 1));
        refreshDashboard();
      }
    } catch {
      toastError("Failed to update notification");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/me/notifications/read-all", {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        setUnreadCount(0);
        success("All notifications marked as read");
        refreshDashboard();
      } else {
        toastError(data.message || "Failed to mark all as read");
      }
    } catch {
      toastError("Network error. Please try again.");
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            ATELIER ALERTS
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            NOTIFICATION CENTER
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Real-time updates regarding order production, express dispatches, and account activity.
          </p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={handleMarkAllRead}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full border border-[#D3C4AC] bg-white hover:bg-[#FAF9F6] text-[#35221A] text-xs font-mono font-bold uppercase tracking-wider transition active:scale-95 self-start sm:self-auto shadow-xs"
          >
            <CheckCheck className="w-4 h-4 text-[#D4AF37]" />
            <span>Mark All Read ({unreadCount})</span>
          </button>
        )}
      </div>

      {/* Categories Bar */}
      <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-1">
        {CATEGORIES.map((cat) => {
          const isSelected = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              className={`px-4 py-2 rounded-full text-xs font-mono font-bold uppercase tracking-wider whitespace-nowrap transition active:scale-95 ${
                isSelected
                  ? "bg-[#35221A] text-[#FAF9F6] shadow-sm"
                  : "bg-white border border-[#E7D6C1] text-[#6B4633] hover:border-[#35221A] hover:text-[#35221A]"
              }`}
            >
              {cat.label}
            </button>
          );
        })}
      </div>

      {/* Notifications List */}
      {loading ? (
        <ListSkeleton count={4} />
      ) : error ? (
        <ErrorState
          message={error}
          onRetry={() => fetchNotifications(pagination.page, activeCategory)}
        />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6 stroke-[1.5]" />}
          title="You're all caught up"
          description={
            activeCategory === "ALL"
              ? "You have no active notifications right now. Order and shipment alerts will be delivered here."
              : `No alerts in the ${activeCategory.toLowerCase()} category at this moment.`
          }
          actionText={activeCategory !== "ALL" ? "View All Categories" : undefined}
          onAction={activeCategory !== "ALL" ? () => setActiveCategory("ALL") : undefined}
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((n) => (
            <NotificationItem
              key={n.id}
              notification={n}
              onMarkRead={handleMarkRead}
            />
          ))}

          <Pagination
            currentPage={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={(p) => fetchNotifications(p, activeCategory)}
          />
        </div>
      )}
    </div>
  );
}
