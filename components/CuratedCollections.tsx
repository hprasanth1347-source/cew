"use client";

import React, { useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export interface CuratedCategoryItem {
  id?: string;
  name: string;
  slug: string;
  image?: string | null;
  description?: string | null;
}

interface CuratedCollectionsProps {
  categories?: CuratedCategoryItem[];
}

export default function CuratedCollections({ categories }: CuratedCollectionsProps = {}) {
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

  if (!categories || categories.length === 0) {
    return null;
  }

  const items = categories.map((cat) => ({
    title: cat.name,
    href: `/shop?category=${encodeURIComponent(cat.slug)}`,
    image: cat.image || "",
    subtitle: cat.description || "Archival Capsule",
  }));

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
    <section className="w-full bg-[#FAF9F6] pt-16 pb-12 overflow-hidden">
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
            className="w-9 h-9 border border-[#C5B49A] rounded-full flex items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FAF9F6] transition-all duration-200 group"
          >
            <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 18l-6-6 6-6" />
            </svg>
          </button>
          <button
            onClick={() => scroll("next")}
            aria-label="Next category"
            className="w-9 h-9 border border-[#C5B49A] rounded-full flex items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FAF9F6] transition-all duration-200 group"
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
          className="flex gap-3.5 sm:gap-5 px-4 sm:px-6 overflow-x-auto snap-x snap-mandatory scroll-smooth cursor-grab active:cursor-grabbing select-none [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          onMouseDown={onMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          {items.map((cat) => (
            <ScrollStaggerItem key={cat.title} className="flex-none w-[170px] xs:w-[210px] sm:w-[260px] md:w-[280px] snap-start">
              <Link
                href={cat.href}
                data-card
                className="block group"
                draggable={false}
              >
                <div className="relative overflow-hidden aspect-[3/4] bg-[#EFE6D6]">
                  {/* Image */}
                  {cat.image ? (
                    <Image
                      src={cat.image}
                      alt={cat.title}
                      fill
                      sizes="(max-width: 640px) 210px, 280px"
                      unoptimized={cat.image.startsWith("data:") || cat.image.startsWith("blob:")}
                      className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                      draggable={false}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#8A7A68] font-mono text-xs uppercase tracking-widest">
                      {cat.title}
                    </div>
                  )}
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
