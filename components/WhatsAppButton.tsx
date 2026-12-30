"use client";

import React from "react";
import { usePathname } from "next/navigation";

export default function WhatsAppButton() {
  const pathname = usePathname();
  if (pathname?.startsWith("/admin")) return null;

  const phoneNumber = "919876543210";
  const defaultMessage = encodeURIComponent(
    "Hello SIDZIL! I have an inquiry about styles, sizing, or my order."
  );

  const isProductPage = pathname?.startsWith("/products/");

  return (
    <aside
      aria-label="Customer support"
      className={`fixed right-4 sm:right-8 z-40 transition-all duration-300 ${
        isProductPage ? "bottom-20 sm:bottom-8" : "bottom-5 sm:bottom-8"
      }`}
    >
      <a
        href={`https://wa.me/${phoneNumber}?text=${defaultMessage}`}
        target="_blank"
        rel="noopener noreferrer"
        className="relative group flex items-center justify-center w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#25D366] hover:bg-[#20bd5a] text-white shadow-[0_4px_16px_rgba(0,0,0,0.18)] hover:shadow-[0_6px_22px_rgba(37,211,102,0.45)] hover:scale-110 active:scale-95 transition-all duration-300 border border-white/30 select-none"
        aria-label="Chat with SIDZIL on WhatsApp"
      >
        {/* Official WhatsApp SVG Icon */}
        <svg
          className="w-5 h-5 sm:w-6 sm:h-6 fill-white shrink-0"
          viewBox="0 0 24 24"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm0 18.13c-1.5 0-2.97-.4-4.25-1.16l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.35c0-4.55 3.7-8.25 8.3-8.25 2.22 0 4.3.86 5.87 2.43a8.2 8.2 0 0 1 2.43 5.83c0 4.55-3.7 8.21-8.3 8.21Zm4.55-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.4-.12-.56.13-.17.25-.65.81-.79.97-.15.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.16-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.56-1.36-.77-1.86-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.86-.87 2.09 0 1.23.9 2.42 1.02 2.59.12.17 1.76 2.71 4.27 3.79.6.26 1.06.41 1.43.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29Z" />
        </svg>

        {/* Hover Tooltip (Desktop) */}
        <span
          role="tooltip"
          className="pointer-events-none absolute right-full mr-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded bg-[#1c1917] text-white text-[11px] font-sans font-medium tracking-wide whitespace-nowrap shadow-md opacity-0 group-hover:opacity-100 transition-opacity duration-200 hidden sm:block"
        >
          WhatsApp Us
        </span>
      </a>
    </aside>
  );
}
