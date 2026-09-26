"use client";

import React from "react";
import Link from "next/link";
import ProductCard from "./ProductCard";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

export interface ProductCardData {
  id: string;
  name: string;
  slug: string;
  price: number;
  compareAtPrice: number | null;
  isNew?: boolean;
  badge?: string | null;
  colors?: string[];
  stock?: number;
  images: Array<{ url: string; alt: string }>;
  variants: Array<{ id: string; size: string; color: string; stock: number; price?: number }>;
  category?: { name: string; slug: string };
}

export default function BestSellers({ products }: { products: ProductCardData[] }) {
  return (
    <section className="py-24 bg-[#FFF9F1] border-b border-[#D3C4AC]/40">
      <ScrollReveal animation="fade-up" duration={0.95} className="max-w-7xl mx-auto px-6 flex items-end justify-between mb-12">
        <div>
          <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-2">
            Latest
          </p>
          <h2 className="font-display text-4xl font-bold text-[#35221A]">
            New Arrivals
          </h2>
        </div>
        <Link
          href="/shop"
          className="text-xs tracking-widest uppercase font-mono text-[#8A7A68] hover:text-[#6B4633] transition-colors border-b border-[#D3C4AC] pb-1"
        >
          View All →
        </Link>
      </ScrollReveal>

      <div className="max-w-7xl mx-auto px-6">
        {products.length === 0 ? (
          <p className="text-sm font-mono text-[#8A7A68] border border-dashed border-[#D3C4AC] py-10 text-center">
            No products have been added yet. Check back soon.
          </p>
        ) : (
          <ScrollStagger staggerDelay={0.14} className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {products.slice(0, 4).map((p, idx) => (
              <ScrollStaggerItem key={p.id}>
                <ProductCard
                  id={p.id}
                  name={p.name}
                  slug={p.slug}
                  price={p.price}
                  comparePrice={p.compareAtPrice}
                  compareAtPrice={p.compareAtPrice}
                  images={p.images}
                  categoryName={p.category?.name}
                  isNew={p.isNew}
                  badge={p.badge}
                  colors={p.colors}
                  stock={p.stock}
                  variants={p.variants}
                  priority={idx < 4}
                />
              </ScrollStaggerItem>
            ))}
          </ScrollStagger>
        )}
      </div>
    </section>
  );
}
