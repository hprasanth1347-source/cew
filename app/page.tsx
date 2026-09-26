import React from "react";
import Hero from "@/components/Hero";
import CuratedCollections from "@/components/CuratedCollections";
import BestSellers from "@/components/BestSellers";
import FeatureStrip from "@/components/FeatureStrip";
import Testimonials from "@/components/Testimonials";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  // Fetch real best seller products from database
  let formattedProducts: import("@/components/BestSellers").ProductCardData[] = [];
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        images: { orderBy: { position: "asc" } },
        variants: { orderBy: { price: "asc" } },
      },
    });

    formattedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      isNew: p.isNew,
      badge: p.isNew ? "NEW" : p.featured ? "BESTSELLER" : null,
      colors: Array.from(new Set(p.variants.map((v) => v.color).filter(Boolean))),
      stock: p.variants.reduce((acc, v) => acc + v.stock, 0),
      images: p.images.map((img) => ({ url: img.url, alt: img.alt })),
      variants: p.variants.map((v) => ({
        id: v.id,
        size: v.size,
        color: v.color,
        stock: v.stock,
        price: v.price,
      })),
    }));
  } catch (err) {
    console.error("Failed to load products for homepage:", err);
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#FFF9F1]">
      {/* 1. Cinematic Hero — 100vh full-bleed with centered logo & scroll fade */}
      <Hero />

      {/* 2. CURATED COLLECTION — NU-inspired horizontal category card slider */}
      <CuratedCollections />

      {/* 3. FEATURED PRODUCTS — Multi-image hover preview product grid */}
      <BestSellers products={formattedProducts} />

      {/* 4. EDITORIAL SPLIT — Craftsmanship / fabric story dual-card */}
      <FeatureStrip />

      {/* 5. TESTIMONIALS — Customer voices */}
      <Testimonials />
    </div>
  );
}
