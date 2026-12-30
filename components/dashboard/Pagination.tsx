"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export default function Pagination({
  currentPage,
  totalPages,
  onPageChange,
  className = "",
}: PaginationProps) {
  if (totalPages <= 1) return null;

  return (
    <nav
      aria-label="Pagination"
      className={`flex items-center justify-center gap-2 pt-6 ${className}`}
    >
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage <= 1}
        className="p-2 rounded-lg border border-[#E7D6C1] bg-[#FFFFFF] text-[#4B2F23] hover:border-[#6B4633] disabled:opacity-40 disabled:pointer-events-none transition"
        aria-label="Previous page"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>

      <div className="flex items-center gap-1 font-mono text-xs">
        {Array.from({ length: totalPages }, (_, i) => i + 1)
          .filter(
            (p) =>
              p === 1 ||
              p === totalPages ||
              (p >= currentPage - 1 && p <= currentPage + 1)
          )
          .map((page, idx, arr) => {
            const prev = arr[idx - 1];
            const hasGap = prev && page - prev > 1;

            return (
              <React.Fragment key={page}>
                {hasGap && <span className="px-1 text-[#8C7B70]">…</span>}
                <button
                  onClick={() => onPageChange(page)}
                  className={`w-8 h-8 rounded-lg font-bold transition ${
                    currentPage === page
                      ? "bg-[#35221A] text-[#FAF9F6] shadow-sm"
                      : "bg-[#FFFFFF] border border-[#E7D6C1] text-[#4B2F23] hover:border-[#6B4633]"
                  }`}
                  aria-current={currentPage === page ? "page" : undefined}
                >
                  {page}
                </button>
              </React.Fragment>
            );
          })}
      </div>

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage >= totalPages}
        className="p-2 rounded-lg border border-[#E7D6C1] bg-[#FFFFFF] text-[#4B2F23] hover:border-[#6B4633] disabled:opacity-40 disabled:pointer-events-none transition"
        aria-label="Next page"
      >
        <ChevronRight className="w-4 h-4" />
      </button>
    </nav>
  );
}
