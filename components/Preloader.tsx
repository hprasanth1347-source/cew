"use client";

import React, { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { SidzilIcon } from "./Logo";
import { useBrand } from "@/context/BrandContext";

export default function Preloader() {
  const [loading, setLoading] = useState(true);
  const { settings } = useBrand();

  useEffect(() => {
    // Respect reduced motion
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReducedMotion) {
      setLoading(false);
      return;
    }

    // Check session
    const hasSeen = sessionStorage.getItem("sidzil_loader_seen");
    if (hasSeen) {
      setLoading(false);
      return;
    }

    const timer = setTimeout(() => {
      setLoading(false);
      try {
        sessionStorage.setItem("sidzil_loader_seen", "true");
      } catch {}
    }, 1100);

    return () => clearTimeout(timer);
  }, []);

  const brandName = settings?.brandName || "SIDZIL";
  const tagline = settings?.tagline || "WEAR YOUR STORY";

  return (
    <AnimatePresence>
      {loading && (
        <motion.div
          key="hexson-style-loader"
          initial={{ opacity: 1 }}
          exit={{
            opacity: 0,
            transition: { duration: 0.4, ease: "easeOut" },
          }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-[#FFF9F1]"
        >
          <div className="flex flex-col items-center justify-center select-none">
            <SidzilIcon className="h-16 w-16 text-[#35221A] animate-pulse mb-3" />
            <span className="font-display text-2xl font-extrabold tracking-tight text-[#35221A]">
              {brandName}
            </span>
            <span className="text-[8px] font-mono tracking-[0.35em] uppercase text-[#6B4633] mt-1">
              {tagline}
            </span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
