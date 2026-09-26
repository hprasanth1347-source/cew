"use client";

import React from "react";
import Link from "next/link";

import { ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export default function CategorySection() {
  const categories = [
    { name: "Shirts", slug: "shirts" },
    { name: "T-Shirts", slug: "t-shirts" },
    { name: "Hoodies", slug: "hoodies" },
    { name: "Cargo Pants", slug: "cargo-pants" },
    { name: "Jeans", slug: "jeans" },
    { name: "Outerwear", slug: "outerwear" },
  ];

  return (
    <section className="border-y border-[#D3C4AC] bg-[#EFE6D6]">
      <div className="max-w-7xl mx-auto px-6">
        <ScrollStagger staggerDelay={0.06} className="grid grid-cols-3 md:grid-cols-6">
          {categories.map((cat, idx) => (
            <ScrollStaggerItem key={cat.slug}>
              <Link
                href={`/shop?category=${encodeURIComponent(cat.name)}`}
                className={`group relative flex flex-col items-center py-8 px-4 hover:bg-[#FFF9F1] transition-colors duration-200 ${
                  idx % 3 !== 2 ? "border-r border-[#D3C4AC]" : "md:border-r border-[#D3C4AC]"
                } ${idx === categories.length - 1 ? "md:border-r-0" : ""}`}
              >
                <span className="text-xs tracking-widest uppercase font-mono text-[#8A7A68] group-hover:text-[#6B4633] transition-colors font-semibold">
                  {cat.name}
                </span>
                {/* Expanding accent underline indicator on hover */}
                <span className="absolute bottom-5 h-px w-0 bg-[#6B4633] transition-all duration-300 ease-out group-hover:w-6" />
              </Link>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </div>
    </section>
  );
}
