"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { motion } from "motion/react";
import { ScrollReveal } from "./ScrollReveal";

export default function FeatureStrip() {
  return (
    <section className="relative overflow-hidden border-y border-[#D3C4AC]">
      <div className="grid md:grid-cols-2">
        {/* Left Side: Editorial Photography with Reveal & Subtle Scale */}
        <ScrollReveal animation="fade-right" duration={1.05} distance={28} className="relative h-64 sm:h-80 md:h-auto min-h-[260px] md:min-h-[440px] overflow-hidden">
          <div className="absolute -top-[10%] -bottom-[10%] left-0 right-0">
            <Image
              alt="SIDZIL Craftsmanship"
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1200&q=85"
              fill
              sizes="(max-width: 768px) 100vw, 50vw"
              className="object-cover object-center transition-transform duration-1000 ease-out hover:scale-105"
            />
          </div>
          <div className="absolute inset-0 bg-[#35221A]/20 pointer-events-none" />
        </ScrollReveal>

        {/* Right Side: Editorial Craftsmanship Copy */}
        <div className="bg-[#FAF9F6] flex flex-col justify-center px-6 sm:px-12 md:px-16 py-10 sm:py-16">
          <ScrollReveal animation="fade-left" duration={0.95} distance={28}>
            <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-3 sm:mb-4">
              Craftsmanship
            </p>

            <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#35221A] leading-tight mb-4 sm:mb-6">
              Built for the
              <br />
              Considered Wearer
            </h2>

            {/* Animated Expanding Accent Line */}
            <motion.div
              initial={{ scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.0, delay: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="h-px bg-[#6B4633] my-4 origin-left w-16"
            />

            <p className="text-sm text-[#6B5D50] leading-relaxed mb-8 max-w-sm font-sans">
              Every piece is sourced from mills with decades of heritage. Heavyweight 240+ GSM combed jersey and 400 GSM French Terry engineered to outlast trends — made to wear, not to discard.
            </p>

            <div>
              <Link
                href="/about"
                className="self-start text-xs tracking-widest uppercase font-mono text-[#6B4633] hover:text-[#35221A] transition-colors border-b border-[#6B4633]/40 pb-1"
              >
                Learn More →
              </Link>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
