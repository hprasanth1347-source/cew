"use client";

import React from "react";
import { Star } from "lucide-react";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export interface TestimonialItem {
  name: string;
  location?: string;
  item: string;
  review: string;
  rating?: number;
}

interface TestimonialsProps {
  testimonials?: TestimonialItem[];
}

export default function Testimonials({ testimonials }: TestimonialsProps = {}) {
  if (!testimonials || testimonials.length === 0) {
    return null;
  }

  const reviews = testimonials.slice(0, 3);

  return (
    <section className="bg-[#FAF9F6] py-12 sm:py-24 border-t border-[#D3C4AC]/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <ScrollReveal animation="fade-up" duration={0.95} className="text-center mb-8 sm:mb-14">
          <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-1.5 sm:mb-2">
            Word on the Street
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#35221A]">
            What Our Customers Say
          </h2>
        </ScrollReveal>

        <ScrollStagger staggerDelay={0.16} className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {reviews.map((r, i) => (
            <ScrollStaggerItem key={i}>
              <div className="bg-white border border-[#D3C4AC]/70 p-6 sm:p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow h-full rounded-2xl">
                <div>
                  <div className="flex gap-1 text-[#6B4633] mb-4">
                    {[...Array(5)].map((_, idx) => (
                      <Star
                        key={idx}
                        className={`w-3.5 h-3.5 ${
                          idx < (r.rating || 5)
                            ? "fill-[#6B4633] text-[#6B4633]"
                            : "text-[#D3C4AC]"
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-sm text-[#4B2F23] leading-relaxed mb-6 font-sans italic">
                    &ldquo;{r.review}&rdquo;
                  </p>
                </div>

                <div className="border-t border-[#D3C4AC]/60 pt-4 flex flex-col">
                  <span className="font-display text-base font-bold text-[#35221A]">
                    {r.name}
                  </span>
                  <span className="text-[10px] font-mono tracking-wider text-[#8A7A68] mt-0.5">
                    {r.location} • <span className="text-[#6B4633]">{r.item}</span>
                  </span>
                </div>
              </div>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </div>
    </section>
  );
}
