"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  const router = useRouter();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { showToast } = useToast();

  const isWish = isInWishlist(id);
  const effectiveComparePrice = comparePrice ?? compareAtPrice ?? null;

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
  const [isHovered, setIsHovered] = useState(false);
  const [loadedImages, setLoadedImages] = useState<Record<number, boolean>>({});
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});
  const [mouseOffset, setMouseOffset] = useState({ x: 0, y: 0 });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const touchStartX = useRef<number | null>(null);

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

  // Performance: Preload hover image (image[1]) when primary image is mounted/visible
  useEffect(() => {
    if (productImages.length > 1 && productImages[1]?.url) {
      const img = new Image();
      img.src = productImages[1].url;
    }
  }, [productImages]);

  // Derived color label
  const primaryColor =
    colors.length > 0
      ? colors[0]
      : variants.length > 0 && variants[0].color
      ? variants[0].color
      : null;

  // Derived badge
  const displayBadge =
    badge ||
    (stock !== undefined && stock <= 0
      ? "SOLD OUT"
      : isNew
      ? "NEW"
      : featured
      ? "BESTSELLER"
      : null);

  // Discount percentage calculation
  const discountPercent =
    effectiveComparePrice && effectiveComparePrice > price
      ? Math.round(((effectiveComparePrice - price) / effectiveComparePrice) * 100)
      : null;

  // Desktop Hover & Mouse Segmentation Preview System
  // Divides the card horizontally into segments corresponding to each available image.
  // Moving mouse smoothly across segments switches preview image with smooth crossfade.
  // Also calculates subtle 5-10px parallax position movement.
  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (prefersReducedMotion || !containerRef.current) return;

      const rect = containerRef.current.getBoundingClientRect();
      const relativeX = (e.clientX - rect.left) / rect.width;
      const relativeY = (e.clientY - rect.top) / rect.height;

      // Subtle parallax movement: max 8px
      const offsetX = (relativeX - 0.5) * 12;
      const offsetY = (relativeY - 0.5) * 12;
      setMouseOffset({ x: offsetX, y: offsetY });

      // Multi-image hover progression across horizontal segments
      if (productImages.length > 1) {
        const segmentCount = Math.min(productImages.length, 4);
        const segmentIndex = Math.min(
          Math.floor(relativeX * segmentCount),
          segmentCount - 1
        );
        setActiveImageIndex(Math.max(0, segmentIndex));
      } else {
        setActiveImageIndex(0);
      }
    },
    [productImages.length, prefersReducedMotion]
  );

  const handleMouseEnter = () => {
    setIsHovered(true);
    // If at least 2 images, switch to hover image immediately
    if (productImages.length > 1) {
      setActiveImageIndex(1);
    }
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setActiveImageIndex(0);
    setMouseOffset({ x: 0, y: 0 });
  };

  // Mobile Touch Swipe Handling
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX.current === null || productImages.length <= 1) return;
    const touchEndX = e.changedTouches[0].clientX;
    const diff = touchStartX.current - touchEndX;

    // Minimum swipe threshold
    if (Math.abs(diff) > 35) {
      if (diff > 0) {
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
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F0E6] rounded-none">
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
                  className={`absolute inset-0 flex items-center justify-center bg-[#EFE6D6] transition-opacity duration-500 ${
                    isActive ? "opacity-100 z-10" : "opacity-0 pointer-events-none"
                  }`}
                >
                  <span className="font-mono text-[10px] text-[#8A7A68] tracking-widest uppercase">
                    SIDZIL ARCHIVE
                  </span>
                </div>
              );
            }

            // Subtle scale 1.02-1.04 on hover + mouse parallax offset (5-10px)
            const transformStyle = prefersReducedMotion
              ? undefined
              : isHovered
              ? `scale(1.03) translate3d(${mouseOffset.x}px, ${mouseOffset.y}px, 0)`
              : "scale(1) translate3d(0, 0, 0)";

            return (
              <img
                key={img.url + idx}
                src={img.url}
                alt={img.alt || `${name} view ${idx + 1}`}
                loading={priority && idx === 0 ? "eager" : "lazy"}
                decoding="async"
                onLoad={() => handleImageLoad(idx)}
                onError={() => handleImageError(idx)}
                style={{
                  transform: transformStyle,
                  transition: prefersReducedMotion
                    ? "opacity 400ms ease"
                    : "opacity 500ms cubic-bezier(0.22, 1, 0.36, 1), transform 500ms cubic-bezier(0.22, 1, 0.36, 1)",
                }}
                className={`absolute inset-0 w-full h-full object-cover object-center will-change-transform ${
                  isActive ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                }`}
              />
            );
          })}
        </Link>

        {/* Badges: Top-Left Minimalist Pill */}
        <div className="absolute top-2.5 left-2.5 z-20 flex flex-col gap-1 pointer-events-none">
          {displayBadge && (
            <span
              className={`text-[9px] font-mono tracking-widest uppercase px-2 py-0.5 shadow-sm ${
                displayBadge === "SOLD OUT"
                  ? "bg-[#35221A]/90 text-[#E7D6C1]"
                  : displayBadge === "NEW"
                  ? "bg-[#35221A] text-[#FFF9F1]"
                  : "bg-[#6B4633] text-[#FFF9F1]"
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
          className="absolute top-2.5 right-2.5 z-20 w-7 h-7 rounded-full bg-[#FFF9F1]/85 backdrop-blur-sm flex items-center justify-center text-[#35221A] hover:text-red-700 hover:scale-110 active:scale-95 transition-all shadow-sm"
          aria-label={isWish ? "Remove from wishlist" : "Add to wishlist"}
        >
          <Heart className={`w-3.5 h-3.5 ${isWish ? "fill-red-700 text-red-700" : ""}`} />
        </button>

        {/* Multi-Image Hover Progression Dash Indicator (Desktop & Mobile) */}
        {productImages.length > 1 && (
          <div className="absolute bottom-2 inset-x-2 z-20 flex items-center justify-center gap-1 pointer-events-none transition-opacity duration-300">
            {productImages.map((_, i) => (
              <span
                key={i}
                className={`h-0.5 rounded-full transition-all duration-300 ${
                  activeImageIndex === i
                    ? "w-4 bg-[#35221A]"
                    : "w-1.5 bg-[#35221A]/30"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* 2. Minimal Editorial Product Details */}
      <div className="pt-2.5 pb-1 flex flex-col items-start w-full">
        {/* Product Name */}
        <Link
          href={productUrl}
          className="font-display text-xs sm:text-sm font-semibold text-[#2B1B14] hover:text-[#6B4633] transition-colors line-clamp-1 mb-0.5 tracking-normal"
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
          <span className="text-xs sm:text-sm font-mono font-bold text-[#35221A]">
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
