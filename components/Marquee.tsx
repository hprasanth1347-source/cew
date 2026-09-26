import React from "react";

export default function Marquee() {
  const text = "SIDZIL — WEAR YOUR STORY — MINIMAL DESIGNS — MAXIMUM IMPACT — ";
  const repeated = text.repeat(6);

  return (
    <div className="bg-[#35221A] text-[#FFF9F1] py-4 border-y border-[#4B2F23] overflow-hidden select-none">
      <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
        <span
          className="text-xs sm:text-sm font-bold tracking-[0.3em] uppercase whitespace-nowrap opacity-90 font-mono"
        >
          {repeated}
        </span>
        <span
          className="text-xs sm:text-sm font-bold tracking-[0.3em] uppercase whitespace-nowrap opacity-90 font-mono"
          aria-hidden="true"
        >
          {repeated}
        </span>
      </div>
    </div>
  );
}
