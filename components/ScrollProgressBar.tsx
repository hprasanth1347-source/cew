"use client";

import React, { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, useScroll, useSpring } from "motion/react";
import { ArrowUp } from "lucide-react";

export default function ScrollProgressBar() {
  const pathname = usePathname();
  const { scrollYProgress, scrollY } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    return scrollY.onChange((latest) => {
      setShowScrollTop(latest > 450);
    });
  }, [scrollY]);

  if (pathname?.startsWith("/admin")) return null;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <>
      {/* Top luxury scroll progress indicator */}
      <motion.div
        className="fixed top-0 left-0 right-0 h-[2.5px] bg-[#6B4633] z-[9999] origin-left pointer-events-none"
        style={{ scaleX }}
      />

      {/* Floating Scroll to Top Pill (Mobile & Desktop) */}
      {showScrollTop && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.8, y: 10 }}
          onClick={scrollToTop}
          aria-label="Scroll to top"
          className="fixed bottom-5 sm:bottom-8 left-4 sm:left-8 z-40 w-10 h-10 rounded-full bg-[#35221A]/90 backdrop-blur-md text-[#FAF9F6] border border-[#D3C4AC]/60 flex items-center justify-center shadow-lg hover:bg-[#6B4633] transition-all active:scale-90"
        >
          <ArrowUp className="w-4 h-4" />
        </motion.button>
      )}
    </>
  );
}
