"use client";

import React, { useRef } from "react";
import Link from "next/link";
import { Sparkles, Shirt, Layers, Wind, Compass } from "lucide-react";
import { ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

interface CategoryPill {
  name: string;
  slug: string;
  tag: string;
  icon?: React.ReactNode;
}

interface CategorySectionProps {
  categories?: Array<{ id?: string; name: string; slug: string }>;
}

export default function CategorySection({ categories: dbCategories }: CategorySectionProps = {}) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  if (!dbCategories || dbCategories.length === 0) {
    return null;
  }

  const iconForSlug = (slug: string) => {
    if (slug.includes("shirt")) return <Shirt className="w-3.5 h-3.5 text-[#6B4633]" />;
    if (slug.includes("hoodie") || slug.includes("jacket")) return <Wind className="w-3.5 h-3.5 text-[#6B4633]" />;
    if (slug.includes("cargo")) return <Compass className="w-3.5 h-3.5 text-[#6B4633]" />;
    return <Layers className="w-3.5 h-3.5 text-[#6B4633]" />;
  };

  const categories: CategoryPill[] = [
    {
      name: "All Drops",
      slug: "",
      tag: "Live Catalog",
      icon: <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />,
    },
    ...dbCategories.map((c) => ({
      name: c.name,
      slug: c.slug,
      tag: "Collection",
      icon: iconForSlug(c.slug.toLowerCase()),
    })),
  ];

  return (
    <section className="border-y border-[#D3C4AC]/60 bg-[#FAF9F6]">
      {/* ── Mobile View: Smooth Horizontal Story Capsule Track ────────────── */}
      <div className="md:hidden relative w-full overflow-hidden py-3">
        {/* Left & Right Subtle Fade Hints for Scrollability */}
        <div className="pointer-events-none absolute left-0 top-0 bottom-0 w-4 bg-gradient-to-r from-[#FAF9F6] to-transparent z-10" />
        <div className="pointer-events-none absolute right-0 top-0 bottom-0 w-6 bg-gradient-to-l from-[#FAF9F6] to-transparent z-10" />

        <div
          ref={scrollContainerRef}
          className="flex items-center gap-2 px-4 overflow-x-auto scrollbar-none snap-x snap-mandatory touch-pan-x"
        >
          {categories.map((cat, idx) => {
            const href = cat.slug ? `/shop?category=${encodeURIComponent(cat.slug)}` : "/shop";
            const isAll = idx === 0;

            return (
              <Link
                key={cat.name}
                href={href}
                className={`snap-start shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-full border text-xs font-mono transition-all duration-200 active:scale-95 shadow-sm ${
                  isAll
                    ? "bg-[#35221A] text-[#FAF9F6] border-[#35221A]"
                    : "bg-[#FFFFFF] text-[#35221A] border-[#D3C4AC] hover:border-[#35221A]"
                }`}
              >
                {cat.icon}
                <span className="font-semibold uppercase tracking-wider text-[11px]">
                  {cat.name}
                </span>
                <span
                  className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase tracking-widest ${
                    isAll
                      ? "bg-[#FAF9F6]/20 text-[#FAF9F6]"
                      : "bg-[#F1E5D5] text-[#6B4633]"
                  }`}
                >
                  {cat.tag}
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* ── Desktop View: Editorial Minimalist Divider Grid ─────────────── */}
      <div className="hidden md:block max-w-7xl mx-auto px-6">
        <ScrollStagger staggerDelay={0.05} className="grid grid-flow-col auto-cols-fr divide-x divide-[#D3C4AC]">
          {categories.slice(1).map((cat) => (
            <ScrollStaggerItem key={cat.slug}>
              <Link
                href={`/shop?category=${encodeURIComponent(cat.slug)}`}
                className="group relative flex flex-col items-center justify-center py-7 px-4 hover:bg-[#FAF9F6] transition-colors duration-200 text-center"
              >
                <span className="text-[11px] tracking-[0.2em] uppercase font-mono text-[#8A7A68] group-hover:text-[#35221A] transition-colors font-bold truncate max-w-full">
                  {cat.name}
                </span>
                <span className="text-[9px] font-mono text-[#6B4633]/70 tracking-widest uppercase mt-0.5 opacity-80 group-hover:opacity-100 transition-opacity">
                  {cat.tag}
                </span>
                {/* Expanding accent underline indicator on hover */}
                <span className="absolute bottom-3 h-[2px] w-0 bg-[#35221A] transition-all duration-300 ease-out group-hover:w-8" />
              </Link>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </div>
    </section>
  );
}
