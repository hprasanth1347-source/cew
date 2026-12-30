"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useBrand } from "@/context/BrandContext";

interface LogoProps {
  className?: string;
  variant?: "light" | "dark";
  showTagline?: boolean;
  size?: "sm" | "md" | "lg" | "header" | "mobile";
  isMobile?: boolean;
  href?: string;
  ariaLabel?: string;
}

export function SidzilIcon({
  className = "w-7 h-7 text-[#FAF9F6]",
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 100 100"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-label="SIDZIL Emblem"
    >
      {/* Top dynamic fluid ribbon curve */}
      <path
        d="M 68 18 C 82 24 88 38 78 52 C 72 60 58 64 42 62 C 34 61 24 55 22 51 C 20 47 24 45 32 46 C 48 48 64 45 70 38 C 76 31 72 23 58 20 C 44 17 30 22 18 32 C 14 36 12 34 14 30 C 20 18 38 12 56 14 C 62 15 66 16 68 18 Z"
      />
      {/* Bottom dynamic fluid ribbon curve */}
      <path
        d="M 32 82 C 18 76 12 62 22 48 C 28 40 42 36 58 38 C 66 39 76 45 78 49 C 80 53 76 55 68 54 C 52 52 36 55 30 62 C 24 69 28 77 42 80 C 56 83 70 78 82 68 C 86 64 88 66 86 70 C 80 82 62 88 44 86 C 38 85 34 84 32 82 Z"
      />
    </svg>
  );
}

export default function Logo({
  className = "",
  variant = "light",
  showTagline = true,
  size = "md",
  isMobile = false,
  href = "/",
  ariaLabel = "SIDZIL Home",
}: LogoProps) {
  const { settings } = useBrand();
  const [imageError, setImageError] = useState(false);

  // Dynamic colors based on light or dark background
  const textColor = variant === "light" ? "text-[#FAF9F6]" : "text-[#35221A]";
  const taglineColor = variant === "light" ? "text-[#E7D6C1]" : "text-[#6B4633]";

  // Choose the optimal custom logo asset if uploaded in admin
  const customLogoUrl = isMobile && settings?.mobileLogo
    ? settings.mobileLogo
    : variant === "dark"
      ? settings?.logoDark || settings?.logo
      : settings?.logoLight || settings?.logo;

  const iconSizes = {
    sm: "w-6 h-6",
    md: "w-7 h-7 sm:w-8 sm:h-8",
    lg: "w-9 h-9 sm:w-10 sm:h-10",
    header: "w-6 h-6 sm:w-7 sm:h-7",
    mobile: "w-6 h-6",
  };

  const textSizes = {
    sm: "text-base sm:text-lg",
    md: "text-lg sm:text-xl",
    lg: "text-xl sm:text-2xl",
    header: "text-lg sm:text-xl",
    mobile: "text-base",
  };

  const brandDisplayName = settings?.brandName || "SIDZIL";
  const brandDisplayTagline = settings?.tagline || "WEAR YOUR STORY";

  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={`inline-flex items-center gap-2.5 sm:gap-3 group select-none transition-all duration-300 ease-out hover:scale-[1.02] hover:opacity-95 active:scale-[0.98] active:opacity-90 ${className}`}
    >
      {/* If custom image uploaded and hasn't errored, render it; otherwise render the authentic SIDZIL SVG emblem and typography */}
      {customLogoUrl && !imageError ? (
        <Image
          src={customLogoUrl}
          alt={`${brandDisplayName} Logo`}
          width={settings.logoWidth || 140}
          height={isMobile ? settings.mobileLogoHeight || 26 : settings.headerLogoHeight || 32}
          unoptimized
          onError={() => setImageError(true)}
          style={{
            height: "auto",
            width: "auto",
            maxHeight: isMobile ? `${settings.mobileLogoHeight || 26}px` : `${settings.headerLogoHeight || 32}px`,
            maxWidth: `${settings.logoWidth || 140}px`,
          }}
          className="object-contain"
        />
      ) : (
        <>
          <SidzilIcon
            className={`${iconSizes[size] || "w-7 h-7"} transition-transform duration-300 ease-out group-hover:scale-105 ${textColor}`}
          />
          <div className="flex flex-col text-left">
            <span
              className={`font-heading tracking-[0.2em] font-extrabold leading-none uppercase ${textSizes[size] || "text-xl"} ${textColor}`}
              style={{ fontFamily: "'Cormorant Garamond', 'Cinzel', 'Playfair Display', Georgia, serif" }}
            >
              {brandDisplayName}
            </span>
            {showTagline && (
              <span
                className={`text-[8px] sm:text-[9px] tracking-[0.35em] font-medium uppercase mt-0.5 leading-none transition-colors duration-300 ${taglineColor}`}
              >
                {brandDisplayTagline}
              </span>
            )}
          </div>
        </>
      )}
    </Link>
  );
}
