"use client";

import React from "react";
import {
  Package,
  CreditCard,
  Truck,
  Sparkles,
  ShieldAlert,
  Bell,
  Check,
} from "lucide-react";

export interface NotificationData {
  id: string;
  title: string;
  message: string;
  type: string;
  isRead: boolean;
  createdAt: string;
}

interface NotificationItemProps {
  notification: NotificationData;
  onMarkRead: (id: string) => void;
}

export default function NotificationItem({
  notification,
  onMarkRead,
}: NotificationItemProps) {
  const getIcon = (type: string) => {
    switch (type.toUpperCase()) {
      case "ORDER":
        return <Package className="w-4 h-4 text-[#6B4633]" />;
      case "PAYMENT":
        return <CreditCard className="w-4 h-4 text-[#1E562A]" />;
      case "SHIPPING":
        return <Truck className="w-4 h-4 text-[#1D4A77]" />;
      case "PROMOTION":
      case "OFFERS":
        return <Sparkles className="w-4 h-4 text-[#D4AF37]" />;
      case "SECURITY":
        return <ShieldAlert className="w-4 h-4 text-[#991B1B]" />;
      default:
        return <Bell className="w-4 h-4 text-[#6B4633]" />;
    }
  };

  const formattedDate = new Date(notification.createdAt).toLocaleDateString(
    "en-IN",
    {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  );

  return (
    <div
      className={`p-4 sm:p-5 rounded-2xl border transition-all duration-200 flex items-start justify-between gap-4 ${
        notification.isRead
          ? "bg-[#FFFFFF] border-[#E7D6C1]"
          : "bg-[#FAF5EE] border-[#D3C4AC] shadow-sm"
      }`}
    >
      <div className="flex items-start gap-3.5 flex-1 min-w-0">
        <div className="w-9 h-9 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] flex items-center justify-center shrink-0 mt-0.5">
          {getIcon(notification.type)}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <h4
              className={`text-xs sm:text-sm font-bold truncate ${
                notification.isRead ? "text-[#4B2F23]" : "text-[#2B1B14] font-extrabold"
              }`}
            >
              {notification.title}
            </h4>
            {!notification.isRead && (
              <span className="w-2 h-2 rounded-full bg-[#D4AF37] shrink-0" />
            )}
          </div>

          <p className="text-xs text-[#6B4633] font-sans leading-relaxed">
            {notification.message}
          </p>

          <span className="text-[10px] font-mono text-[#8C7B70] mt-1.5 block">
            {formattedDate}
          </span>
        </div>
      </div>

      {!notification.isRead && (
        <button
          onClick={() => onMarkRead(notification.id)}
          className="p-1.5 rounded-lg text-[#8C7B70] hover:text-[#35221A] hover:bg-black/5 transition shrink-0"
          title="Mark as read"
          aria-label="Mark as read"
        >
          <Check className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
