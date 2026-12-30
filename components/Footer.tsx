"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useToast } from "@/context/ToastContext";
import { useBrand } from "@/context/BrandContext";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export default function Footer() {
  const pathname = usePathname();
  const [email, setEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const { success, error } = useToast();
  const { settings } = useBrand();

  if (pathname?.startsWith("/admin") || pathname?.startsWith("/account") || pathname?.startsWith("/login")) return null;

  const brandName = settings?.brandName || "CEW";
  const tagline = settings?.tagline || "WEAR YOUR STORY";

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const json = await res.json();
      if (res.ok) {
        success("Welcome to the CEW community.");
        setEmail("");
      } else {
        error(json.message || "Failed to subscribe");
      }
    } catch {
      error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <footer className="border-t border-[#E7D6C1] bg-[#FAF9F6] text-[#251711]">
      <div className="max-w-7xl mx-auto px-6 py-16">
        <ScrollStagger staggerDelay={0.14} className="grid grid-cols-2 md:grid-cols-4 gap-x-8 gap-y-12 mb-16 text-left">
          {/* Col 1: Brand & Follow Us */}
          <ScrollStaggerItem className="col-span-2 md:col-span-1 flex flex-col items-start">
            <Link href="/" className="inline-flex items-center gap-3 mb-5 group">
              <Image
                src="/cew-logo.jpg"
                alt={`${brandName} logo`}
                width={36}
                height={36}
                className="w-9 h-9 rounded-sm object-cover border border-[#E7D6C1] transition-transform duration-300 group-hover:scale-105"
              />
              <div className="flex flex-col">
                <span className="font-display text-2xl font-semibold tracking-[0.26em] text-[#251711] leading-none uppercase">
                  {brandName}
                </span>
                <span className="text-[8px] font-mono tracking-[0.38em] uppercase text-[#6B4633] mt-1 leading-none">
                  {tagline}
                </span>
              </div>
            </Link>

            <p className="text-xs text-[#6B5D50] font-sans leading-relaxed mb-6">
              Architectural streetwear and heavyweight apparel engineered in India. Built with intention, precision drape, and tactile longevity.
            </p>

            <p className="text-[10px] tracking-[0.3em] uppercase font-mono text-[#6B4633] font-semibold mb-3">
              CONNECT
            </p>

            <div className="flex gap-2.5">
              {/* Instagram */}
              <a
                href="https://www.instagram.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="w-9 h-9 flex items-center justify-center border border-[#D3C4AC] bg-[#F7F0E6] text-[#6B4633] hover:text-[#FAF9F6] hover:bg-[#35221A] hover:border-[#35221A] transition-colors"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm5 5.5A4.5 4.5 0 1 0 16.5 12 4.5 4.5 0 0 0 12 7.5ZM17.75 6a.75.75 0 1 1-.75.75.75.75 0 0 1 .75-.75Z" />
                </svg>
              </a>

              {/* WhatsApp */}
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp"
                className="w-9 h-9 flex items-center justify-center border border-[#D3C4AC] bg-[#F7F0E6] text-[#6B4633] hover:text-[#FAF9F6] hover:bg-[#35221A] hover:border-[#35221A] transition-colors"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91C21.96 6.45 17.5 2 12.04 2Zm0 18.13c-1.5 0-2.97-.4-4.25-1.16l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.35c0-4.55 3.7-8.25 8.3-8.25 2.22 0 4.3.86 5.87 2.43a8.2 8.2 0 0 1 2.43 5.83c0 4.55-3.7 8.21-8.3 8.21Zm4.55-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.4-.12-.56.13-.17.25-.65.81-.79.97-.15.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.24-1.47-1.38-1.72-.15-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.15.16-.25.25-.42.08-.17.04-.31-.02-.44-.06-.12-.56-1.36-.77-1.86-.2-.49-.41-.42-.56-.43h-.48c-.17 0-.44.06-.67.31-.23.25-.87.86-.87 2.09 0 1.23.9 2.42 1.02 2.59.12.17 1.76 2.71 4.27 3.79.6.26 1.06.41 1.43.53.6.19 1.14.16 1.57.1.48-.07 1.47-.6 1.68-1.18.21-.58.21-1.07.15-1.18-.06-.1-.23-.17-.48-.29Z" />
                </svg>
              </a>

              {/* YouTube */}
              <a
                href="https://youtube.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="YouTube"
                className="w-9 h-9 flex items-center justify-center border border-[#D3C4AC] bg-[#F7F0E6] text-[#6B4633] hover:text-[#FAF9F6] hover:bg-[#35221A] hover:border-[#35221A] transition-colors"
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                </svg>
              </a>

              {/* X */}
              <a
                href="https://x.com"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="X"
                className="w-9 h-9 flex items-center justify-center border border-[#D3C4AC] bg-[#F7F0E6] text-[#6B4633] hover:text-[#FAF9F6] hover:bg-[#35221A] hover:border-[#35221A] transition-colors"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
              </a>
            </div>
          </ScrollStaggerItem>

          {/* Col 2: Shop */}
          <ScrollStaggerItem>
            <p className="text-[10px] tracking-[0.3em] uppercase font-mono text-[#6B4633] font-semibold mb-4">
              ARCHIVE
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/shop?category=Shirts">
                  Shirts
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/shop?category=T-Shirts">
                  T-Shirts
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/shop?category=Hoodies">
                  Hoodies
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/shop?category=Cargo Pants">
                  Cargo Pants
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#9E6D52] hover:text-[#35221A] transition-colors font-mono font-bold" href="/shop">
                  View Full Catalogue →
                </Link>
              </li>
            </ul>
          </ScrollStaggerItem>

          {/* Col 3: Company */}
          <ScrollStaggerItem>
            <p className="text-[10px] tracking-[0.3em] uppercase font-mono text-[#6B4633] font-semibold mb-4">
              STUDIO
            </p>
            <ul className="space-y-2.5">
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/about">
                  About Atelier
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/contact">
                  Client Care
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/size-guide">
                  Sizing Guide
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#6B5D50] hover:text-[#35221A] transition-colors font-mono" href="/shipping">
                  Shipping & Returns
                </Link>
              </li>
              <li>
                <Link className="text-xs text-[#8C7B70] hover:text-[#35221A] transition-colors font-mono flex items-center gap-1" href="/admin">
                  <span>Control Console</span>
                </Link>
              </li>
            </ul>
          </ScrollStaggerItem>

          {/* Col 4: Get in Touch */}
          <ScrollStaggerItem className="col-span-2 md:col-span-1">
            <p className="text-[10px] tracking-[0.3em] uppercase font-mono text-[#6B4633] font-semibold mb-4">
              DISPATCH
            </p>
            <ul className="space-y-3 font-mono text-xs text-[#6B5D50]">
              <li className="leading-relaxed">
                SIDZIL ATELIER<br />
                Mumbai Design Studio<br />
                Pan-India Express Dispatch
              </li>
              <li>
                <a href="mailto:care@sidzil.com" className="hover:text-[#35221A] transition-colors">
                  care@sidzil.com
                </a>
              </li>
              <li>
                <a href="tel:+919876543210" className="hover:text-[#35221A] transition-colors">
                  +91 98765 43210
                </a>
              </li>
            </ul>

            {/* Newsletter input */}
            <form onSubmit={handleSubscribe} className="mt-5 flex items-center">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Capsule alerts"
                className="w-full bg-[#FFFFFF] border border-[#D3C4AC] text-xs px-3 py-2 text-[#2B1B14] placeholder-[#8C7B70] focus:outline-none focus:border-[#6B4633] font-mono shadow-sm"
              />
              <button
                type="submit"
                disabled={submitting}
                className="bg-[#251711] hover:bg-[#6B4633] text-[#FAF9F6] text-[10px] font-mono font-bold uppercase tracking-[0.18em] px-4 py-2 shrink-0 transition-colors shadow-sm"
              >
                Join
              </button>
            </form>
          </ScrollStaggerItem>
        </ScrollStagger>

        {/* Bottom Copyright & Credit Bar */}
        <ScrollReveal animation="fade" delay={0.1} className="border-t border-[#E7D6C1] pt-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-xs text-[#8C7B70] font-mono text-center sm:text-left">
            © 2026 {brandName}. All rights reserved. Precision Streetwear · Crafted to Endure.
          </p>
          <div className="flex items-center gap-4 text-xs font-mono text-[#8C7B70]">
            <Link href="/terms" className="hover:text-[#35221A] transition-colors">Terms</Link>
            <span>·</span>
            <Link href="/privacy" className="hover:text-[#35221A] transition-colors">Privacy</Link>
            <span>·</span>
            <Link href="/returns" className="hover:text-[#35221A] transition-colors">Returns</Link>
          </div>
        </ScrollReveal>
      </div>
    </footer>
  );
}
