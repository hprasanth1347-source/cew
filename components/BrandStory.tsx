"use client";

import React from "react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export default function BrandStory() {
  const trendingItems = [
    {
      id: "trending-1",
      name: "Tactile Heavyweight Boxy Tee",
      categoryName: "T-Shirts",
      price: 1499,
      comparePrice: 1999,
      colors: ["Off White", "Black"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=800&q=80",
          alt: "Tactile Heavyweight Boxy Tee - Front View",
        },
        {
          url: "https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=800&q=80",
          alt: "Tactile Heavyweight Boxy Tee - Model Alternate View",
        },
      ],
      slug: "classic-oversized-tee",
    },
    {
      id: "trending-2",
      name: "Monochrome Minimal Hoodie 400 GSM",
      categoryName: "Hoodies",
      price: 2899,
      comparePrice: 3499,
      colors: ["Deep Brown", "Warm Taupe"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80",
          alt: "Monochrome Minimal Hoodie - Studio Front",
        },
        {
          url: "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=800&q=80",
          alt: "Monochrome Minimal Hoodie - Model Alternate",
        },
      ],
      slug: "sidzil-signature-hoodie",
    },
    {
      id: "trending-3",
      name: "Relaxed Fit Architectural Cargo",
      categoryName: "Cargo Pants",
      price: 2499,
      comparePrice: 2999,
      colors: ["Olive Moss", "Shadow Black"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=800&q=80",
          alt: "Relaxed Fit Architectural Cargo - Front Pose",
        },
        {
          url: "https://images.unsplash.com/photo-1542272604-780c96856592?auto=format&fit=crop&w=800&q=80",
          alt: "Relaxed Fit Architectural Cargo - Pocket Detail",
        },
      ],
      slug: "tactical-cargo-pant",
    },
    {
      id: "trending-4",
      name: "Signature Streetwear Overshirt",
      categoryName: "Outerwear",
      price: 2999,
      comparePrice: 3799,
      colors: ["Espresso", "Stone Grey"],
      images: [
        {
          url: "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=800&q=80",
          alt: "Signature Streetwear Overshirt - Studio Front",
        },
        {
          url: "https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=800&q=80",
          alt: "Signature Streetwear Overshirt - Alternate Look",
        },
      ],
      slug: "archive-varsity-jacket",
    },
  ];

  return (
    <section className="py-12 sm:py-24 bg-[#FAF9F6] border-b border-[#D3C4AC]/40">
      <ScrollReveal animation="fade-up" duration={0.95} className="max-w-7xl mx-auto px-4 sm:px-6 mb-8 sm:mb-12 flex items-end justify-between">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-1.5 sm:mb-2">
            Popular
          </p>
          <h2 className="font-display text-2xl sm:text-4xl font-bold text-[#35221A]">
            Trending Now
          </h2>
        </div>
        <Link
          href="/shop"
          className="text-xs tracking-widest uppercase font-mono text-[#8A7A68] hover:text-[#6B4633] transition-colors border-b border-[#D3C4AC] pb-1"
        >
          Explore All →
        </Link>
      </ScrollReveal>

      <div className="max-w-7xl mx-auto px-6">
        <ScrollStagger staggerDelay={0.14} className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
          {trendingItems.map((item, idx) => (
            <ScrollStaggerItem key={item.id}>
              <ProductCard
                id={item.id}
                name={item.name}
                slug={item.slug}
                price={item.price}
                comparePrice={item.comparePrice}
                images={item.images}
                categoryName={item.categoryName}
                colors={item.colors}
                priority={idx < 4}
              />
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </div>
    </section>
  );
}
