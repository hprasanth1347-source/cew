"use client";

import React from "react";

interface CircularLoaderProps {
  size?: "sm" | "md" | "lg";
  className?: string;
}

export default function CircularLoader({ size = "md", className = "" }: CircularLoaderProps) {
  // Dimension tokens scaled responsively
  const dimensions = {
    sm: "w-12 h-12",
    md: "w-16 h-16 sm:w-20 sm:h-20",
    lg: "w-20 h-20 sm:w-24 sm:h-24",
  }[size];

  const dotDimensions = {
    sm: "w-2 h-2",
    md: "w-2.5 h-2.5 sm:w-3 sm:h-3",
    lg: "w-3 h-3 sm:w-3.5 sm:h-3.5",
  }[size];

  return (
    <div
      className={`relative flex items-center justify-center ${dimensions} ${className}`}
      aria-hidden="true"
    >
      {/* 1. Soft Ambient Accent Radial Glow */}
      <div className="absolute inset-0 rounded-full bg-[#D4AF37]/20 blur-xl motion-reduce:hidden animate-pulse" />

      {/* 2. Thin Low-Opacity Neutral Background Ring */}
      <div className="absolute inset-0 rounded-full border-[1.5px] border-[#3E271D]/80" />

      {/* 3. Smooth Rotating Progress Arc (Gold Accent Highlight) */}
      <div
        className="absolute inset-0 rounded-full border-[2px] border-transparent border-t-[#D4AF37] border-r-[#D4AF37]/75 border-b-transparent border-l-transparent animate-spin motion-reduce:animate-none"
        style={{
          animationDuration: "1.2s",
          animationTimingFunction: "cubic-bezier(0.4, 0, 0.2, 1)",
        }}
      />

      {/* 4. Concentric Inner Circle for Structural Depth */}
      <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-[#251711] border border-[#3E271D] flex items-center justify-center shadow-inner">
        {/* 5. Center Glow Point (Gold Accent Point with Soft Radial Glow & Gentle Pulse) */}
        <div
          className={`${dotDimensions} rounded-full bg-gradient-to-tr from-[#D4AF37] via-[#F3E5AB] to-[#FFFFFF] shadow-[0_0_14px_rgba(212,175,55,0.9),0_0_28px_rgba(212,175,55,0.5)] animate-pulse motion-reduce:animate-none`}
        />
      </div>
    </div>
  );
}
