"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  actionText?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export default function EmptyState({
  icon,
  title,
  description,
  actionText,
  actionHref,
  onAction,
  className = "",
}: EmptyStateProps) {
  return (
    <div
      className={`py-14 sm:py-20 px-6 text-center flex flex-col items-center justify-center bg-[#FAF9F6] rounded-2xl border border-dashed border-[#D3C4AC] max-w-lg mx-auto ${className}`}
    >
      {icon && (
        <div className="w-14 h-14 rounded-full bg-[#F7F0E6] border border-[#E7D6C1] flex items-center justify-center text-[#6B4633] mb-4 stroke-[1.25]">
          {icon}
        </div>
      )}

      <h3 className="text-lg sm:text-xl font-bold font-serif uppercase tracking-wider text-[#35221A] mb-2">
        {title}
      </h3>

      <p className="text-xs sm:text-sm text-[#6B4633] max-w-xs sm:max-w-sm mb-6 leading-relaxed font-sans">
        {description}
      </p>

      {actionText && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-[0.18em] uppercase rounded-full transition shadow-sm active:scale-95"
        >
          <span>{actionText}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      )}

      {actionText && !actionHref && onAction && (
        <button
          onClick={onAction}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-[0.18em] uppercase rounded-full transition shadow-sm active:scale-95"
        >
          <span>{actionText}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      )}
    </div>
  );
}
