"use client";

import React, { useRef, useState, useCallback } from "react";
import Link from "next/link";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

const CATEGORIES = [
  {
    title: "Shirts",
    href: "/shop?category=shirts",
    image:
      "https://images.unsplash.com/photo-1602810318383-e386cc2a3ccf?auto=format&fit=crop&w=700&q=80",
    subtitle: "Editorial Essentials",
  },
  {
    title: "T-Shirts",
    href: "/shop?category=t-shirts",
    image:
      "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=700&q=80",
    subtitle: "Everyday Comfort",
  },
  {
    title: "Hoodies",
    href: "/shop?category=hoodies",
    image:
      "https://images.unsplash.com/photo-1556821840-3a63f15732ce?auto=format&fit=crop&w=700&q=80",
    subtitle: "Signature Warmth",
  },
  {
    title: "Cargo Pants",
    href: "/shop?category=cargo-pants",
    image:
      "https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=700&q=80",
    subtitle: "Utility & Style",
  },
  {
    title: "Outerwear",
    href: "/shop?category=outerwear",
    image:
      "https://images.unsplash.com/photo-1548126032-079a0fb0099d?auto=format&fit=crop&w=700&q=80",
    subtitle: "Layer Up",
  },
  {
    title: "Bottoms",
    href: "/shop?category=bottoms",
    image:
      "https://images.unsplash.com/photo-1473966968600-fa801b869a1a?auto=format&fit=crop&w=700&q=80",
    subtitle: "Refined Silhouettes",
  },
];

export default function CuratedCollections() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);

  const scroll = useCallback((dir: "prev" | "next") => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.querySelector("[data-card]")?.clientWidth ?? 280;
    el.scrollBy({ left: dir === "next" ? cardWidth + 20 : -(cardWidth + 20), behavior: "smooth" });
  }, []);

  // Mouse drag scroll
  const onMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    setStartX(e.pageX - (scrollRef.current?.offsetLeft ?? 0));
    setScrollLeft(scrollRef.current?.scrollLeft ?? 0);
  };
  const onMouseMove = (e: React.MouseEvent) => {
    if (!isDragging || !scrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - (scrollRef.current.offsetLeft ?? 0);
    scrollRef.current.scrollLeft = scrollLeft - (x - startX);
  };
  const onMouseUp = () => setIsDragging(false);

  return (
    <section className="w-full bg-[#FFF9F1] pt-16 pb-12 overflow-hidden">
      {/* Section Header */}
      <ScrollReveal animation="fade-up" duration={0.95} className="max-w-7xl mx-auto px-6 flex items-end justify-between mb-8">
        <div>
          <p className="text-[10px] font-mono tracking-[0.3em] uppercase text-[#6B4633] mb-2">
            Explore
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#35221A] uppercase">
            Curated Collection
          </h2>
        </div>

        {/* Arrow controls */}
        <div className="hidden sm:flex items-center gap-3">
          <button
            onClick={() => scroll("prev")}
            aria-label="Previous category"
            className="w-9 h-9 border border-[#C5B49A] rounded-full flex items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FFF9F1] transition-all duration-200 group"
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            onClick={() => scroll("next")}
            aria-label="Next category"
            className="w-9 h-9 border border-[#C5B49A] rounded-full flex items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FFF9F1] transition-all duration-200 group"
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
            </svg>
          </button>
        </div>
      </ScrollReveal>

      {/* Slider */}
      <ScrollStagger staggerDelay={0.12} className="w-full">
        <div
          ref={scrollRef}
          className="flex gap-5 pl-6 pr-6 overflow-x-auto scroll-smooth cursor-grab active:cursor-grabbing select-none"
          style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          {CATEGORIES.map((cat) => (
            <ScrollStaggerItem key={cat.title} className="flex-none w-[220px] sm:w-[260px] md:w-[280px]">
              <Link
                href={cat.href}
                data-card
                className="block group"
                draggable={false}
              >
                <div className="relative overflow-hidden aspect-[3/4] bg-[#EFE6D6]">
                  {/* Image */}
                  <img
                    src={cat.image}
                    alt={cat.title}
                    className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                    draggable={false}
                  />
                  {/* Bottom overlay */}
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1D1714]/70 via-[#1D1714]/20 to-transparent p-4 pt-12 translate-y-1 group-hover:translate-y-0 transition-transform duration-300">
                    <p className="text-[9px] font-mono tracking-[0.25em] uppercase text-white/70 mb-0.5">
                      {cat.subtitle}
                    </p>
                    <h3 className="font-display text-lg font-extrabold text-white tracking-tight leading-none">
                      {cat.title}
                    </h3>
                  </div>
                </div>
                {/* Underline link text */}
                <div className="pt-3 flex items-center justify-between">
                  <span className="text-[11px] font-mono tracking-[0.2em] uppercase text-[#35221A] font-bold">
                    {cat.title}
                  </span>
                  <span className="text-[10px] font-mono tracking-wider text-[#6B4633] flex items-center gap-1 group-hover:gap-2 transition-all duration-200">
                    Shop
                    <svg width="10" height="10" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
                    </svg>
                  </span>
                </div>
              </Link>
            </ScrollStaggerItem>
          ))}
        </div>
      </ScrollStagger>

      {/* Mobile arrow row */}
      <div className="flex sm:hidden items-center justify-center gap-4 mt-6 px-6">
        <button
          onClick={() => scroll("prev")}
          aria-label="Previous"
          className="w-9 h-9 border border-[#C5B49A] rounded-full flex items-center justify-center text-[#35221A]"
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          onClick={() => scroll("next")}
          aria-label="Next"
          className="w-9 h-9 border border-[#C5B49A] rounded-full flex items-center justify-center text-[#35221A]"
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>
    </section>
  );
}
