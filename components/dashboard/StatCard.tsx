"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";

interface StatCardProps {
  label: string;
  value: number | string;
  subtext?: string;
  icon: React.ReactNode;
  href?: string;
  accentColor?: string;
}

export default function StatCard({
  label,
  value,
  subtext,
  icon,
  href,
}: StatCardProps) {
  const content = (
    <div className="relative overflow-hidden p-4 sm:p-5 lg:p-6 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] hover:border-[#6B4633] transition-all duration-300 shadow-sm hover:shadow-md group flex flex-col justify-between min-h-[110px]">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#6B4633] font-semibold leading-tight">
          {label}
        </span>
        <div className="w-8 h-8 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23] flex items-center justify-center transition-transform group-hover:scale-110 shrink-0">
          {icon}
        </div>
      </div>

      <div>
        <div className="text-2xl sm:text-3xl lg:text-4xl font-black font-serif text-[#35221A] tracking-tight mb-1">
          {value}
        </div>
        {subtext && (
          <p className="text-xs text-[#8C7B70] font-sans flex items-center gap-1">
            {subtext}
            {href && (
              <ArrowUpRight className="w-3.5 h-3.5 text-[#6B4633] opacity-0 group-hover:opacity-100 transition-opacity" />
            )}
          </p>
        )}
      </div>

      {/* Subtle gold accent corner line on hover */}
      <div className="absolute top-0 right-0 w-12 h-1 bg-gradient-to-l from-[#D4AF37] to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </div>
  );

  if (href) {
    return (
      <Link href={href} className="block">
        {content}
      </Link>
    );
  }

  return content;
}
