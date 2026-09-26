"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { SidzilIcon } from "./Logo";

export default function Hero() {
  const contentRef = useRef<HTMLDivElement>(null);

  // Scroll fade-out on the text block as user scrolls
  useEffect(() => {
    const handleScroll = () => {
      if (!contentRef.current) return;
      const FADE = 480;
      const progress = Math.min(window.scrollY / FADE, 1);
      contentRef.current.style.opacity = `${1 - progress}`;
      contentRef.current.style.transform = `translateY(${-25 * progress}px)`;
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return (
    <section className="relative w-full overflow-hidden bg-[#0F0D0C]" style={{ height: "100dvh", minHeight: "100vh" }}>

      {/* ── Full-bleed background image ──────────────────────────── */}
      <img
        src="/hero-model.jpg"
        alt="SIDZIL editorial model"
        className="absolute inset-0 w-full h-full object-cover object-center brightness-[0.62] contrast-[1.08] grayscale"
        loading="eager"
        fetchPriority="high"
      />

      {/* ── Overall dark tint so white text is always readable ──── */}
      <div className="absolute inset-0 bg-black/30 pointer-events-none" />
      {/* ── Left panel: where the text lives ─────────────────────── */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/40 to-transparent pointer-events-none" />
      {/* ── Top vignette so transparent header blends in ─────────── */}
      <div className="absolute inset-x-0 top-0 h-48 bg-gradient-to-b from-black/70 to-transparent pointer-events-none" />
      {/* ── Bottom fade ──────────────────────────────────────────── */}
      <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/80 to-transparent pointer-events-none" />

      {/* ── LEFT-ALIGNED hero content block ─────────────────────── */}
      <div
        ref={contentRef}
        className="relative z-10 h-full flex flex-col justify-end pb-20 md:pb-24 px-6 sm:px-10 md:px-16 lg:px-24 max-w-3xl will-change-transform"
        style={{ transition: "none" }}
      >
        {/* Top micro-label */}
        <p className="text-[10px] sm:text-[11px] font-mono tracking-[0.35em] uppercase text-white/60 mb-4 sm:mb-5">
          New Collection · 2025
        </p>

        {/* Brand emblem + name row */}
        <div className="flex items-center gap-4 mb-3 sm:mb-4">
          <SidzilIcon className="w-10 h-10 sm:w-14 sm:h-14 text-white opacity-90 drop-shadow-lg shrink-0" />
          <h1 className="font-display text-6xl sm:text-7xl md:text-8xl lg:text-9xl font-extrabold text-white uppercase tracking-tight leading-none drop-shadow-lg">
            SIDZIL
          </h1>
        </div>

        {/* Thin separator */}
        <div className="w-16 sm:w-24 h-px bg-white/40 mb-4 sm:mb-5" />

        {/* Tagline */}
        <p className="text-sm sm:text-base font-mono tracking-[0.28em] uppercase text-white/80 mb-8 sm:mb-10">
          WEAR YOUR STORY
        </p>

        {/* CTA row */}
        <div className="flex flex-wrap items-center gap-5">
          <Link
            href="/shop"
            className="group relative inline-flex items-center gap-3 bg-white text-[#35221A] text-[11px] sm:text-xs font-mono font-bold tracking-[0.25em] uppercase px-7 py-3.5 hover:bg-[#FFF9F1] transition-colors duration-300"
          >
            SHOP NOW
            <svg className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
            </svg>
          </Link>
          <Link
            href="/about"
            className="text-[11px] sm:text-xs font-mono tracking-[0.25em] uppercase text-white/80 hover:text-white transition-colors duration-200 relative py-1 group"
          >
            OUR STORY
            <span className="absolute bottom-0 left-0 w-0 h-px bg-white/60 group-hover:w-full transition-all duration-300" />
          </Link>
        </div>
      </div>

      {/* ── Bottom-right scroll cue ───────────────────────────────── */}
      <div className="absolute bottom-6 right-6 md:right-10 z-10 flex flex-col items-center gap-2 pointer-events-none select-none">
        <span className="text-[8px] font-mono tracking-[0.35em] uppercase text-white/40 [writing-mode:vertical-lr] rotate-180">
          SCROLL
        </span>
        <div className="w-px h-8 bg-gradient-to-b from-transparent via-white/40 to-transparent animate-pulse" />
      </div>

    </section>
  );
}
