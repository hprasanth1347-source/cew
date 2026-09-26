"use client";

import React from "react";
import { Star } from "lucide-react";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export default function Testimonials() {
  const reviews = [
    {
      name: "Rohan K.",
      location: "Bengaluru, Karnataka",
      item: "Heavyweight Boxy Tee",
      review:
        "The fit on this tee is exceptional. Heavyweight combed cotton that drapes with genuine presence. Truly effortless everyday luxury.",
    },
    {
      name: "Arjun M.",
      location: "Chennai, Tamil Nadu",
      item: "400 GSM Minimalist Hoodie",
      review:
        "Finally, a brand that focuses on texture and cut instead of loud logos. The zero-drawstring collar and custom French Terry are unmatched.",
    },
    {
      name: "Vikram S.",
      location: "Mumbai, Maharashtra",
      item: "Architectural Cargo Pant",
      review:
        "Double-turned hems, durable hardware, and the exact drop I was looking for. Shipped promptly and packaged with real care.",
    },
  ];

  return (
    <section className="bg-[#EFE6D6] py-24 border-t border-[#D3C4AC]">
      <div className="max-w-7xl mx-auto px-6">
        <ScrollReveal animation="fade-up" duration={0.95} className="text-center mb-14">
          <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-2">
            Word on the Street
          </p>
          <h2 className="font-display text-4xl font-bold text-[#35221A]">
            What Our Customers Say
          </h2>
        </ScrollReveal>

        <ScrollStagger staggerDelay={0.16} className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {reviews.map((r, i) => (
            <ScrollStaggerItem key={i}>
              <div className="bg-[#FFF9F1] border border-[#D3C4AC] p-8 flex flex-col justify-between shadow-sm hover:shadow-md transition-shadow h-full">
                <div>
                  <div className="flex gap-1 text-[#6B4633] mb-4">
                    {[...Array(5)].map((_, idx) => (
                      <Star key={idx} className="w-3.5 h-3.5 fill-[#6B4633]" />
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
