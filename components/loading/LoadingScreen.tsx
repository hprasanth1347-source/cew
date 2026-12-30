"use client";

import React, { useEffect, useState } from "react";
import { SidzilIcon } from "@/components/Logo";
import CircularLoader from "./CircularLoader";
import LoadingSkeleton from "./LoadingSkeleton";

export default function LoadingScreen() {
  const [isVisible, setIsVisible] = useState(true);
  const [isFadingOut, setIsFadingOut] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    // 1. Session check: Only show full-screen overlay for initial application boot
    try {
      const hasBooted = sessionStorage.getItem("sidzil_app_booted");
      if (hasBooted) {
        setIsVisible(false);
        return;
      }
    } catch {
      // Fallback if sessionStorage is restricted (e.g., incognito storage policies)
    }

    // 3. Real Application Loading Synchronization (NO artificial delay)
    const handleAppReady = () => {
      // Trigger smooth exit transition
      setIsFadingOut(true);
      try {
        sessionStorage.setItem("sidzil_app_booted", "true");
      } catch {}

      // Fully unmount after 650ms exit fade completes
      setTimeout(() => {
        setIsVisible(false);
      }, 650);
    };

    // If document is already completely loaded, dismiss smoothly
    if (document.readyState === "complete") {
      // Micro-tick to allow first paint to settle
      const readyTimer = setTimeout(handleAppReady, 250);
      return () => clearTimeout(readyTimer);
    } else {
      window.addEventListener("load", handleAppReady);
    }

    // 4. Error State & Network Timeout Safety Fallback (6.5 seconds)
    const safetyTimeout = setTimeout(() => {
      if (document.readyState !== "complete") {
        setHasError(true);
      } else {
        handleAppReady();
      }
    }, 6500);

    return () => {
      window.removeEventListener("load", handleAppReady);
      clearTimeout(safetyTimeout);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading SIDZIL experience"
      className={`fixed inset-0 z-[99999] flex flex-col justify-between bg-[#180F0A] text-[#FAF9F6] select-none overflow-hidden transition-all duration-700 ease-out ${
        isFadingOut ? "opacity-0 pointer-events-none scale-[1.01]" : "opacity-100 scale-100"
      }`}
    >
      {/* ── Top Subtle Brand Header ───────────────────────────────── */}
      <header className="w-full max-w-7xl mx-auto px-6 py-6 sm:py-8 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-[#241711] flex items-center justify-center border border-[#3E271D] shadow-inner">
            <SidzilIcon className="w-4 h-4 sm:w-5 sm:h-5 text-[#D4AF37]" />
          </div>
          <span
            className="text-base sm:text-lg font-black tracking-tight text-[#FAF9F6]"
            style={{ fontFamily: "'Outfit', sans-serif" }}
          >
            SIDZIL
          </span>
        </div>

        <span className="text-[9.5px] font-mono tracking-[0.28em] uppercase text-[#A89886]">
          EST. 2026
        </span>
      </header>

      {/* ── Center Stage: Circular Loader, Glowing Center & Brand Texts ─ */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 relative">
        {!hasError ? (
          <div className="flex flex-col items-center text-center max-w-md z-10 py-6">
            {/* 1. Main Circular Loader with Glowing Gold Center Point */}
            <div className="mb-6 sm:mb-7">
              <CircularLoader size="md" />
            </div>

            {/* 2. Main Loading Text (Uppercase, letter-spaced, heading font) */}
            <h2
              className="text-xs sm:text-sm font-bold tracking-[0.26em] text-[#FAF9F6] uppercase mb-1.5"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              WEAR YOUR STORY...
            </h2>

            {/* 3. Secondary Subtle Message */}
            <p className="text-[10px] sm:text-[11px] font-mono tracking-wider text-[#C7B5A3]">
              Loading SIDZIL experience
            </p>
          </div>
        ) : (
          /* Error State Fallback */
          <div className="flex flex-col items-center text-center max-w-sm px-4 z-10 py-6 animate-in fade-in duration-300">
            <div className="w-12 h-12 rounded-full bg-[#241711] border border-[#3E271D] flex items-center justify-center text-[#D4AF37] mb-4">
              <SidzilIcon className="w-6 h-6 text-[#D4AF37]" />
            </div>
            <h3
              className="text-base font-bold text-[#FAF9F6] mb-1.5 uppercase tracking-wider"
              style={{ fontFamily: "'Outfit', sans-serif" }}
            >
              Something went wrong
            </h3>
            <p className="text-xs font-mono text-[#C7B5A3] mb-5">
              We encountered a delay initializing the application archive.
            </p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 rounded-full bg-[#D4AF37] text-[#180F0A] text-xs font-mono font-bold tracking-widest uppercase hover:bg-[#F3E5AB] active:scale-95 transition-all shadow-md"
            >
              Try Again
            </button>
          </div>
        )}

        {/* ── 4. Subtle Skeleton UI Underneath Loader ───────────────── */}
        <div className="w-full mt-4 sm:mt-6">
          <LoadingSkeleton />
        </div>
      </main>

      {/* ── Bottom Micro Brand Footer ─────────────────────────────── */}
      <footer className="w-full py-4 sm:py-6 text-center shrink-0">
        <span className="text-[9px] font-mono tracking-[0.35em] uppercase text-[#8A7969]">
          WEAR YOUR CONFIDENCE • ALL RIGHTS RESERVED
        </span>
      </footer>
    </div>
  );
}
