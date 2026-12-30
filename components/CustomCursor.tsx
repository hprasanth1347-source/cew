"use client";

import React, { useEffect, useRef, useState } from "react";

export default function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);
  const [cursorText, setCursorText] = useState("");
  const [isPointer, setIsPointer] = useState(false);
  const [isEnabled, setIsEnabled] = useState(false);

  useEffect(() => {
    // Only enable on desktop with fine mouse pointer (non-touch)
    if (typeof window === "undefined") return;
    const isFinePointer = window.matchMedia("(pointer: fine)").matches;
    if (!isFinePointer) return;

    setIsEnabled(true);

    let rafId: number | null = null;
    let lastTarget: EventTarget | null = null;

    const onMouseMove = (e: MouseEvent) => {
      if (rafId) cancelAnimationFrame(rafId);

      const clientX = e.clientX;
      const clientY = e.clientY;

      rafId = requestAnimationFrame(() => {
        if (cursorRef.current) {
          cursorRef.current.style.transform = `translate3d(${clientX}px, ${clientY}px, 0) translate(-50%, -50%)`;
          cursorRef.current.style.opacity = "1";
        }
      });

      // Throttle DOM tree lookups to target changes only
      if (e.target !== lastTarget) {
        lastTarget = e.target;
        const target = e.target as HTMLElement;
        if (!target) return;

        const isInteractive = Boolean(
          target.closest("button") || target.closest("a") || target.closest("input") || target.closest("[role='button']")
        );
        setIsPointer(isInteractive);

        if (target.closest("[data-cursor='view']")) {
          setCursorText("VIEW");
        } else if (target.closest("[data-cursor='show']")) {
          setCursorText("SHOW");
        } else {
          setCursorText("");
        }
      }
    };

    const onMouseLeave = () => {
      if (cursorRef.current) {
        cursorRef.current.style.opacity = "0";
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });
    document.addEventListener("mouseleave", onMouseLeave, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  if (!isEnabled) return null;

  return (
    <div
      ref={cursorRef}
      style={{ opacity: 0, willChange: "transform" }}
      className={`fixed top-0 left-0 pointer-events-none z-50 rounded-full flex items-center justify-center font-bold text-[9px] uppercase tracking-widest text-[#FAF9F6] transition-size duration-150 ease-out select-none hidden lg:flex ${
        cursorText
          ? "w-14 h-14 bg-[#35221A]/85 backdrop-blur-sm border border-[#E7D6C1]"
          : isPointer
          ? "w-8 h-8 bg-[#6B4633]/60 backdrop-blur-[1px]"
          : "w-3 h-3 bg-[#6B4633]"
      }`}
    >
      {cursorText}
    </div>
  );
}
