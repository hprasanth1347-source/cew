"use client";

import React from "react";

export default function LoadingSkeleton() {
  return (
    <div
      className="w-full max-w-4xl mx-auto px-4 sm:px-6 flex flex-col items-center opacity-45 pointer-events-none select-none transition-opacity duration-500"
      aria-hidden="true"
    >
      {/* 1. Subtle Horizontal Category / Filter Pill Bar */}
      <div className="w-44 sm:w-56 h-6 sm:h-7 rounded-full bg-[#2A1B14] border border-[#3E271D] mb-7 sm:mb-9 animate-pulse motion-reduce:animate-none" />

      {/* 2. Three Subtle Product Card Skeletons (3:4 aspect ratio matching SIDZIL cards) */}
      <div className="w-full grid grid-cols-2 sm:grid-cols-3 gap-4 sm:gap-6">
        {/* Card 1 */}
        <div className="flex flex-col gap-2.5">
          <div className="relative aspect-[3/4] w-full rounded-2xl bg-[#241711]/80 border border-[#382319] overflow-hidden animate-pulse motion-reduce:animate-none shadow-lg">
            <div className="absolute top-2.5 left-2.5 w-12 h-3.5 rounded-sm bg-[#382319]" />
          </div>
          <div className="w-3/4 h-3 rounded-full bg-[#2A1B14] animate-pulse motion-reduce:animate-none" />
          <div className="w-1/3 h-2.5 rounded-full bg-[#22150F] animate-pulse motion-reduce:animate-none" />
        </div>

        {/* Card 2 */}
        <div className="flex flex-col gap-2.5">
          <div className="relative aspect-[3/4] w-full rounded-2xl bg-[#241711]/80 border border-[#382319] overflow-hidden animate-pulse motion-reduce:animate-none shadow-lg">
            <div className="absolute top-2.5 left-2.5 w-10 h-3.5 rounded-sm bg-[#382319]" />
          </div>
          <div className="w-4/5 h-3 rounded-full bg-[#2A1B14] animate-pulse motion-reduce:animate-none" />
          <div className="w-2/5 h-2.5 rounded-full bg-[#22150F] animate-pulse motion-reduce:animate-none" />
        </div>

        {/* Card 3 (Hidden on smallest mobile screens for clean uncluttered layout, visible on sm+) */}
        <div className="hidden sm:flex flex-col gap-2.5">
          <div className="relative aspect-[3/4] w-full rounded-2xl bg-[#241711]/80 border border-[#382319] overflow-hidden animate-pulse motion-reduce:animate-none shadow-lg">
            <div className="absolute top-2.5 left-2.5 w-14 h-3.5 rounded-sm bg-[#382319]" />
          </div>
          <div className="w-2/3 h-3 rounded-full bg-[#2A1B14] animate-pulse motion-reduce:animate-none" />
          <div className="w-1/4 h-2.5 rounded-full bg-[#22150F] animate-pulse motion-reduce:animate-none" />
        </div>
      </div>
    </div>
  );
}
