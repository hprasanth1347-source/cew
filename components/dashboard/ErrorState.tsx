"use client";

import React from "react";
import { AlertCircle, RefreshCw } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  className?: string;
}

export default function ErrorState({
  title = "Something went wrong",
  message = "We were unable to load your data at this moment. Please check your connection or try again.",
  onRetry,
  className = "",
}: ErrorStateProps) {
  return (
    <div
      className={`py-12 sm:py-16 px-6 text-center flex flex-col items-center justify-center bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] max-w-md mx-auto ${className}`}
    >
      <div className="w-12 h-12 rounded-full bg-[#FBEBEB] text-[#991B1B] flex items-center justify-center mb-4 border border-[#F2C4C4]">
        <AlertCircle className="w-6 h-6 stroke-[1.75]" />
      </div>

      <h3 className="text-base sm:text-lg font-bold font-serif uppercase tracking-wider text-[#35221A] mb-2">
        {title}
      </h3>

      <p className="text-xs sm:text-sm text-[#6B4633] mb-6 max-w-xs font-sans leading-relaxed">
        {message}
      </p>

      {onRetry && (
        <button
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-mono font-bold tracking-wider uppercase rounded-full transition shadow-sm active:scale-95"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}
