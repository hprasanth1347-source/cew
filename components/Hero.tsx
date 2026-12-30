"use client";

import React, { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useScroll, useTransform } from "motion/react";

export default function Hero() {
  const containerRef = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const textOpacity = useTransform(scrollYProgress, [0, 0.4], [1, 0]);
  const bgY = useTransform(scrollYProgress, [0, 1], ["0%", "12%"]);

  return (
    <section
      ref={containerRef}
      className="relative w-full overflow-hidden select-none"
      style={{ height: "100svh" }}
    >
      {/* ── Background Image with Ken-Burns Entrance & Scroll Parallax ── */}
      <motion.div
        initial={{ scale: 1.08, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1] }}
        style={{ y: bgY }}
        className="absolute inset-0 overflow-hidden will-change-transform"
      >
        <Image
          src="/hero-luxury.jpg"
          alt="SIDZIL — Wear Your Confidence"
          fill
          priority
          sizes="100vw"
          className="object-cover object-[78%_center] sm:object-center brightness-[0.88] sm:brightness-95 contrast-[1.04]"
          draggable={false}
        />
      </motion.div>

      {/* ── Editorial Luxury Inset Frame (Architectural borders with subtle corner accents) ── */}
      <div className="absolute inset-2 sm:inset-4 lg:inset-6 rounded-2xl sm:rounded-3xl border border-white/15 pointer-events-none z-20">
        {/* Subtle golden corner ticks */}
        <span className="absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-[#D4AF37]/60" />
        <span className="absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-[#D4AF37]/60" />
        <span className="absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-[#D4AF37]/60" />
        <span className="absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-[#D4AF37]/60" />
      </div>

      {/* ── Multi-layered cinematic gradient: Text protection without hiding the model ── */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent sm:from-black/60 sm:via-black/25 sm:to-transparent pointer-events-none" />
      <div className="absolute inset-x-0 bottom-0 h-48 sm:h-52 bg-gradient-to-t from-black/75 via-black/30 to-transparent pointer-events-none" />
      <div className="absolute top-0 inset-x-0 h-24 bg-gradient-to-b from-black/50 to-transparent pointer-events-none" />

      {/* ── Vertical SCROLL Indicator (Visible & Animated on both Mobile and Desktop) ── */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5 }}
        className="absolute left-3.5 sm:left-6 lg:left-8 bottom-5 sm:bottom-8 z-20 flex flex-col items-center gap-1.5 sm:gap-2 pointer-events-none"
      >
        {/* Animated vertical track */}
        <div className="w-[1.5px] h-7 sm:h-10 bg-white/30 relative overflow-hidden rounded-full">
          <motion.div
            className="absolute top-0 left-0 w-full h-3 sm:h-3.5 bg-[#D4AF37] rounded-full"
            animate={{ y: ["0%", "220%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
          />
        </div>
        {/* Rotated SCROLL text */}
        <span
          className="text-[8px] sm:text-[9px] font-mono tracking-[0.3em] uppercase text-white/70 font-semibold"
          style={{ writingMode: "vertical-rl", transform: "rotate(180deg)" }}
        >
          SCROLL
        </span>
        <div className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
      </motion.div>

      {/* ── Main Hero Content (Left-Aligned, Mobile-Optimized) ── */}
      <motion.div
        style={{ opacity: textOpacity }}
        className="absolute inset-0 flex flex-col justify-end sm:justify-center pl-10 pr-5 sm:px-12 lg:px-16 xl:px-20 pb-16 sm:pb-0 pt-20 sm:pt-0 z-10 pointer-events-none"
      >
        <div className="w-full max-w-[96%] sm:max-w-[60%] lg:max-w-[50%]">

          {/* Label: —— PREMIUM STREETWEAR */}
          <motion.div
            initial={{ opacity: 0, x: -16 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="flex items-center gap-2.5 sm:gap-3 mb-2 sm:mb-3"
          >
            <span className="w-8 sm:w-12 h-[2px] bg-[#D4AF37]" />
            <span className="text-[11px] sm:text-xs font-mono tracking-[0.25em] uppercase text-[#F1E5D5] font-semibold drop-shadow-sm">
              Premium Streetwear
            </span>
          </motion.div>

          {/* Headline: Prominent Bold "WEAR YOUR" + Dramatic Italic Serif "Confidence." */}
          <div className="mb-3 sm:mb-5">
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.8, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col"
            >
              <h1 className="leading-none">
                {/* Line 1: Refined architectural luxury serif headline */}
                <span
                  className="block text-[#FAF9F6] font-semibold uppercase tracking-[0.14em] sm:tracking-[0.16em] drop-shadow-[0_4px_24px_rgba(0,0,0,0.85)]"
                  style={{
                    fontFamily: "var(--font-cormorant-garamond), Georgia, serif",
                    fontSize: "clamp(2.4rem, 6.2vw, 4.9rem)",
                    lineHeight: 1.02,
                  }}
                >
                  WEAR YOUR
                </span>

                {/* Line 2: Sweeping Dramatic Italic Serif: "Confidence." */}
                <span
                  className="block text-[#FAF9F6] drop-shadow-[0_6px_32px_rgba(0,0,0,0.85)] select-none mt-1 sm:mt-2"
                  style={{
                    fontFamily: "var(--font-cormorant-garamond), Georgia, serif",
                    fontWeight: 600,
                    fontStyle: "italic",
                    fontSize: "clamp(3.9rem, 11.5vw, 8.2rem)",
                    lineHeight: 0.92,
                    letterSpacing: "-0.01em",
                    display: "inline-block",
                  }}
                >
                  Confidence<span className="text-[#E7D6C1] not-italic font-sans">.</span>
                </span>
              </h1>
            </motion.div>
          </div>

          {/* Sub-copy: Balanced editorial lines */}
          <motion.p
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.28 }}
            className="text-xs sm:text-[14px] text-white/90 leading-[1.65] mb-6 sm:mb-8 max-w-[320px] sm:max-w-[400px] font-normal drop-shadow-sm"
            style={{ fontFamily: "var(--font-plus-jakarta-sans), sans-serif" }}
          >
            More than just clothing — it&apos;s a mindset.
            <br className="hidden xs:inline" /> Designed for the dreamers, the doers,
            <br className="hidden xs:inline" /> and the ones who never settle.
          </motion.p>

          {/* CTA Buttons Row */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.38 }}
            className="flex flex-wrap items-center gap-3 sm:gap-5 pointer-events-auto"
          >
            {/* Primary: SHOP NOW → (Solid cream pill with button-in-button nested trailing icon) */}
            <Link
              href="/shop"
              className="group relative inline-flex items-center justify-center gap-3 pl-7 pr-2.5 py-2.5 rounded-full bg-[#FAF9F6] text-[#251711] text-[11px] sm:text-[12px] font-mono font-bold tracking-[0.2em] uppercase hover:bg-[#E7D6C1] transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] shadow-lg hover:shadow-2xl shrink-0"
            >
              <span>SHOP NOW</span>
              <span className="w-8 h-8 rounded-full bg-[#221610]/10 flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105 group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                <span className="text-xs font-bold leading-none">↗</span>
              </span>
            </Link>

            {/* Secondary: OUR STORY (Glass pill with play icon) */}
            <Link
              href="/about"
              className="group inline-flex items-center gap-3 pl-6 pr-3 py-2.5 rounded-full bg-white/10 hover:bg-white/20 backdrop-blur-md border border-white/30 hover:border-white/60 text-white text-[11px] sm:text-[12px] font-mono font-semibold tracking-[0.18em] uppercase transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] active:scale-[0.98] shrink-0 shadow-md"
            >
              <span>OUR STORY</span>
              <span className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center transition-all duration-500 ease-[cubic-bezier(0.32,0.72,0,1)] group-hover:scale-105">
                <svg
                  width="8"
                  height="9"
                  viewBox="0 0 11 12"
                  fill="currentColor"
                  className="ml-0.5 text-white"
                >
                  <path d="M1 1.5l8.5 4.5L1 10.5V1.5z" />
                </svg>
              </span>
            </Link>
          </motion.div>

        </div>
      </motion.div>
    </section>
  );
}
