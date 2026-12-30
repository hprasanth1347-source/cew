"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Sparkles } from "lucide-react";
import { useBrand } from "@/context/BrandContext";
import { useAuth } from "@/context/AuthContext";

const BYPASS_PREFIXES = ["/admin", "/login", "/forgot-password", "/reset-password"];

export default function MaintenanceGate({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { settings } = useBrand();
  const { user } = useAuth();

  const isStaff = Boolean(
    user?.role && ["SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"].includes(user.role.toUpperCase())
  );
  const isBypassRoute = BYPASS_PREFIXES.some((prefix) => pathname.startsWith(prefix));

  if (settings.maintenanceMode && !isBypassRoute && !isStaff) {
    return (
      <div className="min-h-[80vh] flex items-center justify-center bg-[#FAF9F6] px-6 py-20 text-center">
        <div className="max-w-lg w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-3xl p-8 sm:p-12 shadow-sm space-y-5">
          <div className="w-12 h-12 rounded-full bg-[#35221A] text-[#D4AF37] flex items-center justify-center mx-auto">
            <Sparkles className="w-5 h-5" />
          </div>
          <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#6B4633]">
            {settings.brandName || "SIDZIL"} ATELIER
          </p>
          <h1 className="text-3xl font-serif text-[#2B1B14]">
            Scheduled Maintenance in Progress
          </h1>
          <p className="text-sm text-[#6B4633] leading-relaxed">
            We are curating new releases and performing essential upgrades. The storefront will return shortly.
          </p>
          {settings.supportEmail && (
            <p className="text-xs font-mono text-[#4B2F23]">
              Need assistance? Reach us at{" "}
              <a href={`mailto:${settings.supportEmail}`} className="underline font-bold">
                {settings.supportEmail}
              </a>
            </p>
          )}
          <div className="pt-2">
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B4633] hover:text-[#2B1B14]"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Staff Console Sign In
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
