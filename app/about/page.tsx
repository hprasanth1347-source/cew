"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useBrand } from "@/context/BrandContext";
import { ScrollReveal } from "@/components/ScrollReveal";
import {
  ArrowRight,
  Scissors,
  MessageCircle,
} from "lucide-react";

export default function AboutPage() {
  const { settings } = useBrand();
  const brandName = settings?.brandName || "CEW";

  const chapters = [
    {
      num: "01",
      subtitle: "THE REBELLION",
      title: "The Era of Disposable Hype",
      text: "Modern streetwear lost its soul to fast-fashion conglomerates. Lightweight 140 GSM poly-blends, printed on cheap blanks, designed to shrink, warp, and be discarded after four washes. We founded CEW to draw a line in the sand. Real style has physical gravity.",
      quote: "If a garment cannot survive five years of relentless daily wear, it does not leave our cutting table.",
    },
    {
      num: "02",
      subtitle: "THE ARCHITECTURE",
      title: "Kinetic Streetwear Cuts",
      text: "A great silhouette is not just 'baggy' — it is engineered. Our patterns balance relaxed, dropped-shoulder ease with disciplined sleeve lengths and proportional torso draping. Every piece accommodates fluid bodily movement while holding a sharp, intentional shape.",
      quote: "Volume without structure is laziness. We engineer volume with precision.",
    },
    {
      num: "03",
      subtitle: "THE ORIGIN",
      title: "India's Textile Mastery",
      text: "India is the cotton heart of the world, yet global luxury labels take our raw craft and sell it back at ten times the price. We work directly with generational textile masters in Tiruppur and Coimbatore, transforming homegrown staple cotton into museum-grade streetwear fabrics.",
      quote: "Rooted in heritage. Tailored for modern asphalt.",
    },
  ];

  return (
    <div className="min-h-screen bg-[#FAF9F6] text-[#221610] selection:bg-[#221610] selection:text-[#FAF9F6] pt-24 sm:pt-28 pb-20 overflow-hidden">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* ── 1. EDITORIAL HERO HEADER ───────────────────────────────── */}
        <section className="pt-6 sm:pt-10 pb-12 sm:pb-16 text-center max-w-3xl mx-auto">
          <ScrollReveal animation="fade-up" duration={0.65}>
            <div className="flex justify-center mb-6">
              <svg
                viewBox="0 0 48 48"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="w-16 h-16 sm:w-20 sm:h-20 text-[#251711]"
                aria-label={`${brandName} monogram logo`}
              >
                <polygon
                  points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeOpacity="0.9"
                />
                <polygon
                  points="24,7.5 38,15.6 38,32.4 24,40.5 10,32.4 10,15.6"
                  stroke="#6B4633"
                  strokeWidth="0.9"
                  strokeOpacity="0.7"
                />
                <path
                  d="M21 17.5C17.4 17.5 15 19.9 15 24C15 28.1 17.4 30.5 21 30.5"
                  stroke="currentColor"
                  strokeWidth="2.1"
                  strokeLinecap="square"
                />
                <path
                  d="M22.5 17.5H29M22.5 24H28M22.5 30.5H29M22.5 17.5V30.5"
                  stroke="#6B4633"
                  strokeWidth="1.6"
                  strokeLinecap="square"
                />
                <path
                  d="M29.5 17.5L31.4 30.5L33.5 22.5L35.6 30.5L37.5 17.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="square"
                  strokeLinejoin="miter"
                />
              </svg>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" duration={0.7}>
            <div className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-[#35221A]/5 border border-[#D3C4AC] text-xs font-mono text-[#6B4633] mb-6 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37] animate-pulse" />
              <span className="tracking-[0.25em] uppercase font-bold text-[10.5px]">
                The {brandName} Atelier Manifesto
              </span>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" duration={0.8} delay={0.1}>
            <h1 className="leading-tight mb-5 select-none">
              <span
                className="block text-xs sm:text-sm font-mono tracking-[0.38em] uppercase text-[#8A7A68] font-bold mb-2"
              >
                WE DON&apos;T CHASE FLEETING SEASONS
              </span>
              <span
                className="block text-3xl sm:text-5xl lg:text-6xl font-black text-[#221610] tracking-tight uppercase font-outfit"
              >
                We Build Modern
              </span>
              <span
                className="block text-4xl sm:text-6xl lg:text-7xl font-bold text-[#35221A] mt-1 select-none"
                style={{
                  fontFamily: "'Playfair Display', Georgia, serif",
                  fontStyle: "italic",
                }}
              >
                Relics<span className="text-[#D4AF37] not-italic font-sans">.</span>
              </span>
            </h1>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" duration={0.8} delay={0.2}>
            <p className="text-sm sm:text-base lg:text-lg text-[#6B5E52] leading-relaxed max-w-2xl mx-auto font-sans">
              Born from an obsession with heavyweight fabrics, kinetic proportions, and unapologetic minimalism.
              Clothing engineered not just to be worn, but to become your second skin.
            </p>
          </ScrollReveal>
        </section>

        {/* ── 2. VISUAL ATELIER ANCHOR WITH EDITORIAL FRAMING ────────── */}
        <ScrollReveal animation="scale-up" duration={0.9} delay={0.15}>
          <div className="relative rounded-2xl sm:rounded-3xl overflow-hidden border border-[#D3C4AC]/80 shadow-xl mb-16 sm:mb-24 bg-[#EFECE6] group">
            {/* Corner Accent Hairlines */}
            <div className="absolute inset-3 pointer-events-none z-10 hidden sm:block">
              <span className="absolute top-0 left-0 w-3 h-3 border-t border-l border-[#D4AF37]" />
              <span className="absolute top-0 right-0 w-3 h-3 border-t border-r border-[#D4AF37]" />
              <span className="absolute bottom-0 left-0 w-3 h-3 border-b border-l border-[#D4AF37]" />
              <span className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-[#D4AF37]" />
            </div>

            <div className="relative w-full h-[360px] sm:h-[500px] lg:h-[560px]">
              <Image
                src="/atelier-manifesto.jpg"
                alt={`${brandName} Master Atelier and Pattern Drafting`}
                fill
                sizes="(max-width: 1280px) 100vw, 1280px"
                className="object-cover object-center transition-transform duration-700 group-hover:scale-105 brightness-[0.92] contrast-[1.03]"
              />
            </div>

            {/* Gradient Overlay for Readable Badge */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent pointer-events-none" />

            {/* Floating Glass Metadata Badge */}
            <div className="absolute bottom-4 left-4 right-4 sm:left-8 sm:bottom-8 sm:right-auto max-w-md bg-[#0A0A0C]/85 backdrop-blur-md px-5 py-4 rounded-xl border border-white/15 text-white shadow-2xl flex items-start gap-3.5 z-20">
              <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/20 border border-[#D4AF37]/40 flex items-center justify-center shrink-0 text-[#D4AF37] mt-0.5">
                <Scissors className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-mono font-bold tracking-wider uppercase text-[#FAF9F6] flex items-center gap-2">
                  <span>ATELIER SPEC 01</span>
                  <span className="w-1.5 h-1.5 rounded-full bg-[#D4AF37]" />
                  <span className="text-[#D4AF37]">TIRUPPUR ARCHIVE</span>
                </p>
                <p className="text-[11.5px] text-white/80 font-sans leading-snug mt-1">
                  Precision pattern drafting & garment weight inspection. Every prototype goes through 12 wash-and-wear stress cycles before release.
                </p>
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* ── 3. THREE NARRATIVE CHAPTERS ────────────────────────────── */}
        <section className="mb-20 sm:mb-28 space-y-12 sm:space-y-16">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-[#D4AF37] font-bold block mb-1">
              THE STORY
            </span>
            <h2 className="text-2xl sm:text-4xl font-black font-outfit uppercase text-[#221610]">
              How We Work
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
            {chapters.map((chap, idx) => (
              <ScrollReveal key={chap.num} animation="fade-up" duration={0.8} delay={idx * 0.12}>
                <div className="bg-white border border-[#D3C4AC]/70 rounded-2xl p-6 sm:p-8 flex flex-col justify-between h-full shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                  {/* Subtle top border accent on hover */}
                  <span className="absolute top-0 inset-x-0 h-1 bg-[#D4AF37] scale-x-0 group-hover:scale-x-100 transition-transform duration-300 origin-left" />

                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-xs font-mono tracking-[0.25em] text-[#D4AF37] font-bold">
                        {chap.subtitle}
                      </span>
                      <span className="text-2xl font-mono font-bold text-[#E2DACB] group-hover:text-[#D4AF37] transition-colors">
                        {chap.num}
                      </span>
                    </div>

                    <h3 className="text-xl font-bold font-outfit text-[#221610] mb-3 leading-snug">
                      {chap.title}
                    </h3>

                    <p className="text-xs sm:text-sm text-[#5D5245] leading-relaxed font-sans mb-6">
                      {chap.text}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-[#F0EAE1]">
                    <p className="text-xs italic font-serif text-[#35221A] leading-relaxed">
                      &ldquo;{chap.quote}&rdquo;
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            ))}
          </div>
        </section>

        {/* ── 4. CLIMAX CALL TO ACTION (CONVERSION MOMENT) ──────────── */}
        <section className="py-12 border-t border-[#D3C4AC]/60 text-center max-w-2xl mx-auto">
          <ScrollReveal animation="fade-up" duration={0.8}>
            <span className="text-[10px] font-mono tracking-[0.3em] uppercase text-[#D4AF37] font-bold block mb-2">
              DISCOVER THE EXPERIENCE
            </span>
            <h2 className="text-2xl sm:text-4xl font-black font-outfit uppercase text-[#221610] mb-3">
              Ready to Wear Your Confidence?
            </h2>
            <p className="text-xs sm:text-sm text-[#6B5E52] font-sans leading-relaxed mb-8 max-w-lg mx-auto">
              Explore our current seasonal drops or get in touch with our concierge team for custom sizing and inquiries.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <Link
                href="/shop"
                className="group inline-flex items-center gap-2.5 px-7 py-3.5 rounded-full bg-[#221610] text-[#FAF9F6] text-xs font-mono font-bold tracking-[0.18em] uppercase hover:bg-[#35221A] transition active:scale-95 shadow-lg"
              >
                <span>EXPLORE THE COLLECTION</span>
                <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
              </Link>

              <Link
                href="/contact"
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-white hover:bg-[#FAF9F6] text-[#221610] text-xs font-mono font-bold tracking-[0.16em] uppercase border border-[#D3C4AC] transition active:scale-95 shadow-sm"
              >
                <MessageCircle className="w-4 h-4 text-[#D4AF37]" />
                <span>CONNECT WITH CONCIERGE</span>
              </Link>
            </div>
          </ScrollReveal>
        </section>

      </div>
    </div>
  );
}
