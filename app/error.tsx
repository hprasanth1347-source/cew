"use client";

import React from "react";
import Link from "next/link";
import { RefreshCw, Home } from "lucide-react";

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="min-h-screen bg-[#FAF9F6] flex flex-col items-center justify-center px-4 text-center">
      <span className="text-xs font-mono tracking-[0.3em] text-[#6B4633] uppercase">
        SYSTEM NOTICE
      </span>
      <h1 className="text-3xl sm:text-5xl font-bold font-serif text-[#35221A] uppercase tracking-wide mt-2 mb-4">
        SOMETHING WENT WRONG
      </h1>
      <p className="text-sm text-[#4B2F23] max-w-md mb-8">
        We encountered an unexpected glitch while fetching this page. Please try refreshing or return to the main archive.
      </p>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={() => reset()}
          className="inline-flex items-center gap-2 px-6 py-3 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition shadow"
        >
          <RefreshCw className="w-4 h-4" />
          <span>TRY AGAIN</span>
        </button>

        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 border border-[#6B4633] text-[#4B2F23] hover:bg-[#E7D6C1] text-xs font-bold tracking-widest uppercase rounded-full transition"
        >
          <Home className="w-4 h-4" />
          <span>RETURN HOME</span>
        </Link>
      </div>
    </div>
  );
}
