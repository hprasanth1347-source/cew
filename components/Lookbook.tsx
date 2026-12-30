"use client";

import React, { useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { ChevronLeft, ChevronRight, ArrowUpRight } from "lucide-react";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export default function Lookbook() {
  const scrollRef = useRef<HTMLDivElement>(null);

  const lookbookItems = [
    {
      title: "LOOK 01 / EARTH & CONCRETE",
      subtitle: "Signature 400 GSM Hoodie in Deep Brown",
      image: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1000&q=80",
      link: "/products/sidzil-signature-hoodie",
    },
    {
      title: "LOOK 02 / MONOLITH SILHOUETTE",
      subtitle: "Classic Oversized Tee in Pure Cream",
      image: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=1000&q=80",
      link: "/products/classic-oversized-tee",
    },
    {
      title: "LOOK 03 / TACTICAL METROPOLIS",
      subtitle: "Urban 6-Pocket Tactical Cargo Pants",
      image: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=1000&q=80",
      link: "/products/urban-cargo-pants",
    },
    {
      title: "LOOK 04 / CHENILLE HERITAGE",
      subtitle: "Street Varsity Bomber Jacket",
      image: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=1000&q=80",
      link: "/products/street-varsity-jacket",
    },
  ];

  const scroll = (direction: "left" | "right") => {
    if (scrollRef.current) {
      const offset = direction === "left" ? -400 : 400;
      scrollRef.current.scrollBy({ left: offset, behavior: "smooth" });
    }
  };

  return (
    <section className="py-16 sm:py-24 bg-[#F1E5D5] overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header with Navigation Controls */}
        <ScrollReveal animation="fade-up" duration={0.95} className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 sm:mb-12">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <span className="w-8 h-[1px] bg-[#6B4633]" />
              <span className="text-xs sm:text-sm font-bold tracking-[0.25em] text-[#6B4633] uppercase">
                EDITORIAL
              </span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#35221A] uppercase">
              SEASON 01 LOOKBOOK
            </h2>
          </div>

          <div className="flex items-center gap-3 mt-4 sm:mt-0">
            <button
              onClick={() => scroll("left")}
              className="w-10 h-10 rounded-full border border-[#B89F87] flex items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FAF9F6] transition shadow-sm"
              aria-label="Scroll left"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => scroll("right")}
              className="w-10 h-10 rounded-full border border-[#B89F87] flex items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FAF9F6] transition shadow-sm"
              aria-label="Scroll right"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </ScrollReveal>

        {/* Scroll Snap Carousel */}
        <ScrollStagger staggerDelay={0.14}>
          <div
            ref={scrollRef}
            className="flex gap-6 overflow-x-auto pb-4 snap-x snap-mandatory scrollbar-none"
            style={{ scrollbarWidth: "none" }}
          >
            {lookbookItems.map((item, index) => (
              <ScrollStaggerItem
                key={index}
                className="snap-start flex-none w-[280px] sm:w-[360px] lg:w-[400px] group relative rounded-2xl overflow-hidden shadow-lg bg-[#E7D6C1]"
              >
                <div className="aspect-[3/4] relative overflow-hidden">
                  <Image
                    src={item.image}
                    alt={item.title}
                    fill
                    sizes="(max-width: 640px) 280px, (max-width: 1024px) 360px, 400px"
                    className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#2B1B14]/85 via-transparent to-transparent" />
                </div>

                <div className="absolute bottom-0 left-0 right-0 p-6 text-[#FAF9F6] flex flex-col justify-end">
                  <span className="text-xs font-mono tracking-widest text-[#E7D6C1] uppercase mb-1">
                    {item.title}
                  </span>
                  <h3 className="text-lg font-bold font-serif mb-4 leading-snug">
                    {item.subtitle}
                  </h3>
                  <Link
                    href={item.link}
                    className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#FAF9F6] group-hover:text-[#E7D6C1] transition"
                  >
                    <span>SHOP THIS LOOK</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </Link>
                </div>
              </ScrollStaggerItem>
            ))}
          </div>
        </ScrollStagger>
      </div>
    </section>
  );
}
