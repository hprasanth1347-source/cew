"use client";

import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

export default function CustomCursor() {
  const [position, setPosition] = useState({ x: -100, y: -100 });
  const [cursorText, setCursorText] = useState("");
  const [isPointer, setIsPointer] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    // Only enable on desktop with mouse pointer (non-touch)
    if (typeof window === "undefined") return;
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    if (isTouch) return;

    const onMouseMove = (e: MouseEvent) => {
      setPosition({ x: e.clientX, y: e.clientY });
      setIsVisible(true);

      const target = e.target as HTMLElement;
      if (!target) return;

      if (target.closest("button") || target.closest("a") || target.closest("input")) {
        setIsPointer(true);
      } else {
        setIsPointer(false);
      }

      if (target.closest("[data-cursor='view']")) {
        setCursorText("VIEW");
      } else if (target.closest("[data-cursor='show']")) {
        setCursorText("SHOW");
      } else {
        setCursorText("");
      }
    };

    const onMouseLeave = () => setIsVisible(false);

    window.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseleave", onMouseLeave);

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseleave", onMouseLeave);
    };
  }, []);

  if (!isVisible) return null;

  return (
    <motion.div
      className={`fixed top-0 left-0 pointer-events-none z-50 rounded-full flex items-center justify-center font-bold text-[9px] uppercase tracking-widest text-[#FFF9F1] transition-transform duration-75 ease-out select-none hidden lg:flex ${
        cursorText
          ? "w-14 h-14 bg-[#35221A]/85 backdrop-blur-sm border border-[#E7D6C1]"
          : isPointer
          ? "w-8 h-8 bg-[#6B4633]/60 backdrop-blur-[1px]"
          : "w-3 h-3 bg-[#6B4633]"
      }`}
      animate={{
        x: position.x - (cursorText ? 28 : isPointer ? 16 : 6),
        y: position.y - (cursorText ? 28 : isPointer ? 16 : 6),
      }}
      transition={{ type: "spring", damping: 30, stiffness: 400, mass: 0.1 }}
    >
      {cursorText}
    </motion.div>
  );
}
