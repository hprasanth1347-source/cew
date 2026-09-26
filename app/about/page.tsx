"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { useBrand } from "@/context/BrandContext";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "@/components/ScrollReveal";

export default function AboutPage() {
  const { settings } = useBrand();

  const brandName = settings?.brandName || "SIDZIL";
  const tagline = settings?.tagline || "WEAR YOUR STORY";

  return (
    <div className="min-h-screen pt-16 bg-[#FFF9F1]">
      {/* 1. Hero Banner: 60vh with image background and dark gradient overlay */}
      <div className="relative h-[60vh] min-h-[420px] overflow-hidden">
        <img
          alt={`About ${brandName}`}
          src="https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=2000&q=85"
          className="object-cover absolute inset-0 w-full h-full"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgba(53,34,26,0.45) 0%, rgba(53,34,26,0.88) 100%)",
          }}
        />
        <div className="absolute inset-0 flex flex-col justify-end px-6 pb-16 max-w-7xl mx-auto z-10">
          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-[10px] tracking-[0.3em] text-[#E7D6C1] uppercase font-mono mb-3"
          >
            Our Story
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15 }}
            className="font-display text-5xl sm:text-6xl font-bold text-[#FFF9F1]"
          >
            About {brandName}
          </motion.h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 py-20">
        {/* 2. Grid: Left: Story copy + line, Right: Beige Stats Box with 4 stats */}
        <div className="grid md:grid-cols-2 gap-16 items-start mb-24">
          <ScrollReveal animation="fade-right" duration={0.95} distance={28}>
            <div className="h-px bg-[#6B4633] my-4 origin-left w-16" />
            <h2 className="font-display text-4xl font-bold text-[#35221A] mb-6 leading-tight">
              Founded on the Conviction That Less Is Everything
            </h2>
            <p className="text-sm text-[#6B5D50] leading-relaxed mb-6 font-sans">
              {brandName} was established from a simple conviction: fewer, better pieces, cut for how men and women actually dress. No invented hype cycles, just considered design and timeless architectural streetwear from day one.
            </p>
            <p className="text-sm text-[#6B5D50] leading-relaxed font-sans">
              Every piece we make is designed to outlast the season — crafted from heavyweight combed natural fibers and finished with the same obsessive care whether it's our first drop or our thousandth. We intend to earn your trust one order at a time.
            </p>
          </ScrollReveal>

          <ScrollReveal animation="fade-left" duration={0.95} distance={28} className="bg-[#EFE6D6] p-10 border border-[#D3C4AC]">
            <div className="grid grid-cols-2 gap-8">
              <div>
                <p className="font-display text-4xl font-bold text-[#6B4633] mb-1">2024</p>
                <p className="text-[10px] tracking-widest uppercase font-mono text-[#8A7A68]">
                  Founded
                </p>
              </div>
              <div>
                <p className="font-display text-4xl font-bold text-[#6B4633] mb-1">6</p>
                <p className="text-[10px] tracking-widest uppercase font-mono text-[#8A7A68]">
                  Core Categories
                </p>
              </div>
              <div>
                <p className="font-display text-4xl font-bold text-[#6B4633] mb-1">D2C</p>
                <p className="text-[10px] tracking-widest uppercase font-mono text-[#8A7A68]">
                  Direct to Consumer
                </p>
              </div>
              <div>
                <p className="font-display text-4xl font-bold text-[#6B4633] mb-1">100%</p>
                <p className="text-[10px] tracking-widest uppercase font-mono text-[#8A7A68]">
                  Natural Fibres
                </p>
              </div>
            </div>
          </ScrollReveal>
        </div>

        {/* 3. Principles: 3 bordered cards */}
        <div className="mb-24">
          <ScrollReveal animation="fade-up" duration={0.95}>
            <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-8">
              Principles
            </p>
          </ScrollReveal>
          <ScrollStagger staggerDelay={0.16} className="grid md:grid-cols-3 gap-6">
            <ScrollStaggerItem className="border border-[#D3C4AC] p-8 bg-[#FFF9F1] shadow-sm">
              <div className="h-px bg-[#6B4633] my-4 origin-left w-12" />
              <h3 className="font-display text-xl font-semibold text-[#35221A] mb-4">
                Material Integrity
              </h3>
              <p className="text-sm text-[#6B5D50] leading-relaxed font-sans">
                We use only natural fibres — 240+ GSM combed organic cotton, 400 GSM brushed French Terry, and breathable weaves. Synthetics belong in laboratories, not wardrobes.
              </p>
            </ScrollStaggerItem>

            <ScrollStaggerItem className="border border-[#D3C4AC] p-8 bg-[#FFF9F1] shadow-sm">
              <div className="h-px bg-[#6B4633] my-4 origin-left w-12" />
              <h3 className="font-display text-xl font-semibold text-[#35221A] mb-4">
                Ethical Production
              </h3>
              <p className="text-sm text-[#6B5D50] leading-relaxed font-sans">
                Every atelier in our network has been visited personally. We know the craftsmen, enforce fair wages, and prioritize human integrity throughout our entire supply chain.
              </p>
            </ScrollStaggerItem>

            <ScrollStaggerItem className="border border-[#D3C4AC] p-8 bg-[#FFF9F1] shadow-sm">
              <div className="h-px bg-[#6B4633] my-4 origin-left w-12" />
              <h3 className="font-display text-xl font-semibold text-[#35221A] mb-4">
                Considered Design
              </h3>
              <p className="text-sm text-[#6B5D50] leading-relaxed font-sans">
                We release measured batch drops, no more. Time is spent on drape, proportion, and tactile longevity rather than relentless seasonal proliferation.
              </p>
            </ScrollStaggerItem>
          </ScrollStagger>
        </div>

        {/* 4. Where We Operate */}
        <ScrollReveal animation="fade-up" duration={0.95} className="mb-24 border border-[#D3C4AC] p-10 bg-[#EFE6D6]">
          <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-3">
            Where We Operate
          </p>
          <h2 className="font-display text-2xl font-bold text-[#35221A] mb-4">
            Rooted in India, Shipped Nationwide
          </h2>
          <p className="text-sm text-[#6B5D50] leading-relaxed max-w-2xl font-sans">
            Our design studio and fulfillment operations are based in India — from where we pack and ship contemporary minimalist menswear to discerning customers across every state and district. Local at heart, considered by design.
          </p>
        </ScrollReveal>

        {/* 5. Bottom CTA */}
        <ScrollReveal animation="fade-up" duration={0.95} className="pt-12 border-t border-[#D3C4AC] flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h3 className="font-display text-2xl font-bold text-[#35221A] mb-2">
              Ready to explore the collection?
            </h3>
            <p className="text-sm text-[#6B5D50]">
              Pieces designed to outlast the season.
            </p>
          </div>
          <div>
            <Link
              href="/shop"
              className="inline-block px-8 py-3.5 bg-[#4B2F23] text-[#FFF9F1] text-xs tracking-widest uppercase font-mono hover:bg-[#35221A] transition-colors shrink-0"
            >
              Shop Now
            </Link>
          </div>
        </ScrollReveal>
      </div>
    </div>
  );
}
