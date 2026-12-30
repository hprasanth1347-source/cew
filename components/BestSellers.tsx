"use client";

import React, { useRef, useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { ChevronLeft, ChevronRight, Heart } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";
import { ScrollReveal } from "./ScrollReveal";

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  isNew?: boolean;
  badge?: string | null;
  colors?: string[];
  stock?: number;
  images: Array<{ url: string; alt: string }>;
  variants: Array<{ id: string; size: string; color: string; stock: number; price?: number }>;
  category?: { name: string; slug: string };
}

// ─── Single Product Card in Hexson Minimalist Luxury Style ───────────────────
function HexsonCard({ product }: { product: ProductCardData }) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const isWish = isInWishlist(product.id);
  const [isHovered, setIsHovered] = useState(false);

  const primaryImage =
    product.images[0]?.url ||
    "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80";
  const hoverImage = product.images[1]?.url || primaryImage;

  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null;

  const categoryLabel = product.category?.name || "Apparel";
  const badgeLabel = product.badge || (product.isNew ? "NEW" : null);

  return (
    <div
      className="group cursor-pointer select-none"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <Link href={`/products/${product.slug}`} className="block">
        {/* Image Container with 3:4 Aspect Ratio and Subtle Hover Zoom */}
        <div className="relative overflow-hidden bg-[#F1E5D5] aspect-[3/4]">
          <motion.div
            className="absolute inset-0"
            whileHover={{ scale: 1.06 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
          >
            <Image
              src={isHovered && hoverImage !== primaryImage ? hoverImage : primaryImage}
              alt={product.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover transition-opacity duration-500"
            />
          </motion.div>

          {/* Badge */}
          {badgeLabel && (
            <span className="absolute top-3 left-3 bg-[#35221A] text-[#FAF9F6] text-[10px] font-mono tracking-widest px-2.5 py-1 uppercase z-10 shadow-sm pointer-events-none">
              {badgeLabel}
            </span>
          )}

          {/* Wishlist Button */}
          <button
            type="button"
            aria-label={isWish ? "Remove from wishlist" : "Add to wishlist"}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              toggleWishlist(product.id);
            }}
            className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-[#FAF9F6]/85 backdrop-blur-sm flex items-center justify-center text-[#6B4633] hover:text-[#C85A32] hover:bg-[#FAF9F6] transition-all opacity-100 sm:opacity-0 sm:group-hover:opacity-100 shadow-sm"
          >
            <Heart
              className={`w-4 h-4 transition-colors ${
                isWish ? "fill-[#C85A32] text-[#C85A32]" : "text-[#6B4633]"
              }`}
            />
          </button>
        </div>

        {/* Product Details */}
        <div className="pt-3.5 space-y-1">
          <p className="text-[10px] tracking-widest text-[#8A7A68] uppercase font-mono">
            {categoryLabel}
          </p>
          <p className="text-sm font-display font-semibold text-[#35221A] group-hover:text-[#6B4633] transition-colors truncate">
            {product.name}
          </p>
          <div className="flex items-center gap-2 pt-0.5">
            <p className="text-sm text-[#6B4633] font-mono font-medium">
              ₹{Math.round(product.price).toLocaleString("en-IN")}
            </p>
            {product.compareAtPrice && product.compareAtPrice > product.price && (
              <>
                <p className="text-xs text-[#9C8B78] font-mono line-through">
                  ₹{Math.round(product.compareAtPrice).toLocaleString("en-IN")}
                </p>
                {discountPercent && (
                  <p className="text-[10px] text-[#A3543F] font-mono font-bold">
                    {discountPercent}% OFF
                  </p>
                )}
              </>
            )}
          </div>
        </div>
      </Link>
    </div>
  );
}

// ─── Infinite Smooth Auto-Scrolling Marquee Track ────────────────────────────
function HexsonCarousel({ products }: { products: ProductCardData[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const isPaused = useRef(false);
  const isUserTouching = useRef(false);
  const scrollPos = useRef(0);
  const resumeTimeout = useRef<NodeJS.Timeout | null>(null);
  const [mounted, setMounted] = useState(false);

  // Duplicate items to ensure seamless infinite looping ribbon
  const items = products.length < 5 ? [...products, ...products, ...products, ...products] : [...products, ...products];

  const pause = () => {
    if (resumeTimeout.current) clearTimeout(resumeTimeout.current);
    isPaused.current = true;
  };

  const resume = (delay = 1000) => {
    if (resumeTimeout.current) clearTimeout(resumeTimeout.current);
    resumeTimeout.current = setTimeout(() => {
      isPaused.current = false;
    }, delay);
  };

  useEffect(() => {
    setMounted(true);
  }, []);

  // Safety watchdog: ensure it NEVER gets stuck permanently on mobile
  useEffect(() => {
    const watchdog = setInterval(() => {
      if (isPaused.current && !isUserTouching.current) {
        isPaused.current = false;
      }
    }, 3500);
    return () => clearInterval(watchdog);
  }, []);

  useEffect(() => {
    if (!mounted) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (prefersReduced) return;

    let animId: number;
    let lastTime = performance.now();
    // Smooth 46px per second luxury drift
    const speed = 46;

    const step = (now: number) => {
      const el = containerRef.current;
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (el && !isPaused.current && el.scrollWidth > 0) {
        scrollPos.current += speed * dt;
        const half = el.scrollWidth / 2;
        if (half > 0) {
          if (scrollPos.current >= half) {
            scrollPos.current -= half;
          }
          if (scrollPos.current < 0) {
            scrollPos.current += half;
          }
        }
        el.scrollLeft = scrollPos.current;
      }
      animId = requestAnimationFrame(step);
    };

    animId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(animId);
  }, [mounted]);

  const handleTouchStart = () => {
    isUserTouching.current = true;
    pause();
  };

  const handleTouchEnd = () => {
    isUserTouching.current = false;
    if (containerRef.current) {
      scrollPos.current = containerRef.current.scrollLeft;
    }
    resume(1200);
  };

  const handleTouchCancel = () => {
    isUserTouching.current = false;
    if (containerRef.current) {
      scrollPos.current = containerRef.current.scrollLeft;
    }
    resume(600);
  };

  const handleScroll = () => {
    if (isUserTouching.current && containerRef.current) {
      scrollPos.current = containerRef.current.scrollLeft;
    }
  };

  const scrollByAmount = (amount: number) => {
    pause();
    const el = containerRef.current;
    if (el) {
      scrollPos.current += amount;
      el.scrollBy({ left: amount, behavior: "smooth" });
    }
    resume(2000);
  };

  return (
    <div className="relative group/carousel w-full">
      {/* Navigation Arrow Left (Visible on desktop & touch hover) */}
      <button
        type="button"
        onClick={() => scrollByAmount(-280)}
        aria-label="Scroll left"
        className="hidden sm:flex absolute -left-2 sm:-left-3 top-[36%] -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FAF9F6]/95 backdrop-blur-md border border-[#D3C4AC] items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FAF9F6] shadow-md transition-all sm:opacity-0 sm:group-hover/carousel:opacity-100 active:scale-95"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>

      {/* Navigation Arrow Right (Visible on desktop & touch hover) */}
      <button
        type="button"
        onClick={() => scrollByAmount(280)}
        aria-label="Scroll right"
        className="hidden sm:flex absolute -right-2 sm:-right-3 top-[36%] -translate-y-1/2 z-20 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#FAF9F6]/95 backdrop-blur-md border border-[#D3C4AC] items-center justify-center text-[#35221A] hover:bg-[#35221A] hover:text-[#FAF9F6] shadow-md transition-all sm:opacity-0 sm:group-hover/carousel:opacity-100 active:scale-95"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* Scrollable Track with Seamless Auto Movement */}
      <div
        ref={containerRef}
        onMouseEnter={pause}
        onMouseLeave={() => resume(300)}
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        onTouchCancel={handleTouchCancel}
        onScroll={handleScroll}
        className="overflow-x-auto touch-pan-x [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-4 sm:px-6 cursor-grab active:cursor-grabbing will-change-scroll"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        <div className="flex gap-3.5 sm:gap-6 w-max py-2">
          {items.map((p, idx) => (
            <div key={`${p.id}-${idx}`} className="w-[185px] xs:w-[220px] sm:w-[270px] shrink-0">
              <HexsonCard product={p} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Section Component ──────────────────────────────────────────────────
export default function BestSellers({ products }: { products: ProductCardData[] }) {
  return (
    <section className="py-12 sm:py-24 bg-[#FAF9F6] border-b border-[#D3C4AC]/40 overflow-hidden">
      {/* Header matching hexson.in */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 flex items-end justify-between mb-8 sm:mb-12">
        <ScrollReveal animation="fade-up" duration={0.85}>
          <div>
            <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-1.5 sm:mb-2">
              Latest
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#35221A]">
              New Arrivals
            </h2>
          </div>
        </ScrollReveal>

        <ScrollReveal animation="fade-up" duration={0.85} delay={0.1}>
          <Link
            href="/shop"
            className="text-xs tracking-widest uppercase font-mono text-[#8A7A68] hover:text-[#6B4633] transition-colors border-b border-[#D3C4AC] pb-1"
          >
            View All →
          </Link>
        </ScrollReveal>
      </div>

      {/* Product Ribbon Marquee Carousel */}
      {products.length === 0 ? (
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-sm font-mono text-[#8A7A68] border border-dashed border-[#D3C4AC] py-10 text-center">
            No products have been added yet. Check back soon.
          </p>
        </div>
      ) : (
        <HexsonCarousel products={products} />
      )}
    </section>
  );
}
