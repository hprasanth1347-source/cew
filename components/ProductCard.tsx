"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";
import { useToast } from "@/context/ToastContext";

export interface ProductCardProps {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice?: number | null;
  comparePrice?: number | null;
  images: Array<{ url: string; alt?: string; order?: number }>;
  categoryName?: string;
  isNew?: boolean;
  featured?: boolean;
  badge?: string | null;
  colors?: string[];
  stock?: number;
  variants?: Array<{ id: string; size: string; color: string; stock: number; price?: number }>;
  priority?: boolean;
}

export default function ProductCard({
  id,
  name,
  slug,
  price,
  compareAtPrice,
  comparePrice,
  images = [],
  categoryName,
  isNew,
  featured,
  badge,
  colors = [],
  stock,
  variants = [],
  priority = false,
}: ProductCardProps) {
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const isWish = isInWishlist(id);
  const effectiveComparePrice = comparePrice ?? compareAtPrice ?? null;
  const primaryColor = colors[0] || (variants[0]?.color ?? null);
  const displayBadge = stock === 0 ? "SOLD OUT" : badge || (isNew ? "NEW" : featured ? "BESTSELLER" : null);
  const discountPercent = effectiveComparePrice && effectiveComparePrice > price
    ? Math.round(((effectiveComparePrice - price) / effectiveComparePrice) * 100)
    : null;

  // Normalized image list (fallback to placeholder if empty)
  const productImages =
    images.length > 0
      ? images
      : [
        {
          url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80",
          alt: name,
        },
      ];

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [loadedImages, setLoadedImages] = useState<Record<number, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);
  const touchStartY = useRef<number | null>(null);

  // Check prefers-reduced-motion
  useEffect(() => {
    if (typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
      setPrefersReducedMotion(mediaQuery.matches);
      const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
      mediaQuery.addEventListener("change", handler);
      return () => mediaQuery.removeEventListener("change", handler);
    }
  }, []);

  // Lazy hover image preloading: load image[1] ONLY when user hovers or interacts
  const handleMouseEnter = () => {
    if (productImages.length > 1) {
      setActiveImageIndex(1);
    }
  };

  const handleMouseLeave = () => {
    setActiveImageIndex(0);
  };

  // Optimized segment switching without per-pixel React state updates
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (productImages.length <= 1 || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const relativeX = (e.clientX - rect.left) / rect.width;
      const segmentCount = Math.min(productImages.length, 3);
      const segmentIndex = Math.min(
        Math.floor(relativeX * segmentCount),
        segmentCount - 1
      );
      const nextIndex = Math.max(0, segmentIndex);
      setActiveImageIndex((curr) => (curr !== nextIndex ? nextIndex : curr));
    },
    [productImages.length]
  );

  // Mobile Touch Swipe Handling (prevents hijacking vertical page scroll)
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || touchStartY.current === null || productImages.length <= 1) return;
    const touchEndX = e.changedTouches[0].clientX;
    const touchEndY = e.changedTouches[0].clientY;
    const diffX = touchStartX.current - touchEndX;
    const diffY = touchStartY.current - touchEndY;

    // Minimum swipe threshold & require horizontal dominance to avoid vertical scroll conflict
    if (Math.abs(diffX) > 40 && Math.abs(diffX) > Math.abs(diffY) * 1.5) {
      if (diffX > 0) {
        // Swiped left -> next image
        setActiveImageIndex((prev) => (prev + 1) % productImages.length);
      } else {
        // Swiped right -> prev image
        setActiveImageIndex(
          (prev) => (prev - 1 + productImages.length) % productImages.length
        );
      }
    }
    touchStartX.current = null;
    touchStartY.current = null;
  };

  // Keyboard navigation: Space key previews next image
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === " " && productImages.length > 1) {
      e.preventDefault();
      setActiveImageIndex((prev) => (prev + 1) % productImages.length);
    }
  };

  const handleImageLoad = (index: number) => {
    setLoadedImages((prev) => ({ ...prev, [index]: true }));
  };

  const handleImageError = (index: number) => {
    setFailedImages((prev) => ({ ...prev, [index]: true }));
  };

  const productUrl = `/products/${slug}${primaryColor ? `?color=${encodeURIComponent(primaryColor)}` : ""}`;

  return (
    <div
      ref={containerRef}
      onMouseEnter={handleMouseEnter}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onKeyDown={handleKeyDown}
      tabIndex={0}
      role="article"
      aria-label={`${name}, ${primaryColor || ""}, starts at ₹${price}`}
      className="group relative flex flex-col justify-between overflow-hidden bg-transparent select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6B4633] transition-all"
    >
      {/* 1. Large Editorial Product Image Area (Fixed 3:4 aspect ratio, zero layout shift) */}
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F0E6] border border-[#E7D6C1]/60 group-hover:border-[#B89F87]/80 transition-colors duration-300 rounded-none">
        {/* Clickable Image Area navigating directly to /products/[slug] without popup modal */}
        <Link
          href={productUrl}
          className="block w-full h-full relative overflow-hidden"
          aria-label={`View ${name} product details`}
        >
          {/* Skeleton Shimmer Loading Placeholder */}
          {!loadedImages[0] && !failedImages[0] && (
            <div className="absolute inset-0 bg-gradient-to-r from-[#EFE6D6] via-[#F7F0E6] to-[#EFE6D6] animate-pulse" />
          )}

          {/* Render All Product Images with Smooth 400-700ms Crossfade & Subtle Parallax */}
          {productImages.map((img, idx) => {
            const isActive = activeImageIndex === idx;
            const isFailed = failedImages[idx];

            if (isFailed) {
              return (
                <div
                  key={idx}
                  className={`absolute inset-0 flex items-center justify-center bg-[#EFE6D6] transition-opacity duration-500 ${isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none"
                    }`}
                >
                  <span className="font-mono text-[10px] text-[#8A7A68] tracking-widest uppercase">
                    SIDZIL ARCHIVE
                  </span>
                </div>
              );
            }

            // Render only primary image by default, plus hover image if hovered or active
            if (idx > 1 && !isActive) return null;

            return (
              <Image
                key={img.url + idx}
                src={img.url}
                alt={img.alt || `${name} view ${idx + 1}`}
                fill
                priority={priority && idx === 0}
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                unoptimized={img.url.startsWith("data:") || img.url.startsWith("blob:")}
                onLoad={() => handleImageLoad(idx)}
                onError={() => handleImageError(idx)}
                style={{
                  transition: prefersReducedMotion
                    ? "opacity 300ms ease"
                    : "opacity 400ms cubic-bezier(0.22, 1, 0.36, 1), transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={`object-cover object-center will-change-transform group-hover:scale-[1.03] ${isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                  }`}
              />
            );
          })}
        </Link>

        {/* Badges: Top-Left Minimalist Pill */}
        <div className="absolute top-2.5 left-2.5 z-20 flex flex-col gap-1 pointer-events-none">
          {displayBadge && (
            <span
              className={`text-[9px] font-mono tracking-widest uppercase px-2 py-0.5 shadow-sm ${displayBadge === "SOLD OUT"
                  ? "bg-[#251711]/90 text-[#E7D6C1]"
                  : displayBadge === "NEW"
                    ? "bg-[#251711] text-[#FAF9F6]"
                    : "bg-[#6B4633] text-[#FAF9F6]"
                }`}
            >
              {displayBadge}
            </span>
          )}
        </div>

        {/* Wishlist Button: Top-Right Glassmorphism */}
        <button
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            toggleWishlist(id);
            showToast(
              isWish ? `Removed ${name} from wishlist` : `Saved ${name} to wishlist`,
              "success"
            );
          }}
          className="absolute top-2.5 right-2.5 z-20 w-8 h-8 sm:w-7 sm:h-7 rounded-full bg-[#FAF9F6]/85 backdrop-blur-sm flex items-center justify-center text-[#35221A] hover:text-red-700 hover:scale-110 active:scale-95 transition-all shadow-sm"
          aria-label={isWish ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-4 h-4 sm:w-3.5 sm:h-3.5 ${isWish ? "fill-red-700 text-red-700" : ""}`} />
        </button>

        {/* Multi-Image Hover Progression Dash Indicator (Desktop & Mobile) */}
        {productImages.length > 1 && (
          <div className="absolute bottom-2 inset-x-2 z-20 flex items-center justify-center gap-1 pointer-events-none transition-opacity duration-300">
            {productImages.map((_, i) => (
              <span
                key={i}
                className={`h-0.5 rounded-full transition-all duration-300 ${activeImageIndex === i
                    ? "w-4 bg-[#35221A]"
                    : "w-1.5 bg-[#35221A]/30"
                  }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* 2. Minimal Editorial Product Details */}
      <div className="pt-3 pb-1 flex flex-col items-start w-full">
        {/* Product Name */}
        <Link
          href={productUrl}
          className="font-display text-sm sm:text-[15px] font-semibold text-[#251711] hover:text-[#6B4633] transition-colors line-clamp-1 mb-0.5 tracking-[0.02em]"
        >
          {name}
        </Link>

        {/* Color / Short Variant Information */}
        <p className="text-[11px] font-mono text-[#8A7A68] line-clamp-1 mb-1 tracking-tight">
          {primaryColor
            ? primaryColor
            : colors.length > 1
              ? `${colors.length} Colors`
              : categoryName || "Apparel"}
        </p>

        {/* Price & Discount */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs sm:text-sm font-mono font-bold text-[#251711]">
            {variants.length > 1 ? `Starts at ` : ""}₹{price.toLocaleString("en-IN")}
          </span>

          {effectiveComparePrice && effectiveComparePrice > price && (
            <>
              <span className="text-[10px] sm:text-xs font-mono text-[#8A7A68] line-through">
                ₹{effectiveComparePrice.toLocaleString("en-IN")}
              </span>
              {discountPercent && (
                <span className="text-[9px] font-mono text-[#A3543F] font-semibold">
                  {discountPercent}% OFF
                </span>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
