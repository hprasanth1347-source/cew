import React from "react";
import Hero from "@/components/Hero";
import CategorySection from "@/components/CategorySection";
import CuratedCollections from "@/components/CuratedCollections";
import BestSellers from "@/components/BestSellers";
import FeatureStrip from "@/components/FeatureStrip";
import Testimonials from "@/components/Testimonials";
import { prisma } from "@/lib/prisma";

import { cacheRemember } from "@/lib/redis";

// Enable Incremental Static Regeneration (ISR) with 60s cache revalidation
export const revalidate = 60;

export default async function HomePage() {
  // Fetch real best seller products, categories, and reviews from cached store
  let formattedProducts: import("@/components/BestSellers").ProductCardData[] = [];
  let categories: import("@/components/CuratedCollections").CuratedCategoryItem[] = [];
  let formattedReviews: import("@/components/Testimonials").TestimonialItem[] = [];

  try {
    const cachedData = await cacheRemember("homepage:catalog:v1", 60, async () => {
      const [products, dbCategories, reviews] = await Promise.all([
        prisma.product.findMany({
          where: { isActive: true },
          orderBy: { createdAt: "desc" },
          take: 12,
          include: {
            category: { select: { name: true, slug: true } },
            images: { orderBy: { position: "asc" } },
            variants: { orderBy: { price: "asc" } },
          },
        }),
        prisma.category.findMany({
          orderBy: { name: "asc" },
        }),
        prisma.review.findMany({
          where: { isApproved: true },
          take: 3,
          orderBy: { createdAt: "desc" },
          include: {
            product: { select: { name: true } },
          },
        }),
      ]);
      return { products, dbCategories, reviews };
    });

    const products = cachedData?.products || [];
    const dbCategories = cachedData?.dbCategories || [];
    const reviews = cachedData?.reviews || [];

    formattedProducts = products.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      compareAtPrice: p.compareAtPrice,
      isNew: p.isNew,
      badge: p.isNew ? "NEW" : p.featured ? "BESTSELLER" : null,
      category: p.category ? { name: p.category.name, slug: p.category.slug } : undefined,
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

    categories = dbCategories.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
      image: c.image,
      description: c.description,
    }));

    if (reviews && reviews.length > 0) {
      formattedReviews = reviews.map((r) => ({
        name: r.userName || "Verified Customer",
        location: "Verified Purchaser",
        item: r.product?.name || "SIDZIL Piece",
        review: r.comment,
        rating: r.rating,
      }));
    }
  } catch (err) {
    console.error("Failed to load products for homepage:", err);
  }

  return (
    <div className="flex flex-col w-full min-h-screen bg-[#FAF9F6]">
      {/* 1. Warm Luxury Hero — Editorial photo with floating glassmorphism card (Hexson style) */}
      <Hero />

      {/* 2. Category Strip — Real categories from catalog */}
      <CategorySection categories={categories} />

      {/* 3. New Arrivals — Infinite Auto-Scrolling Marquee Carousel */}
      <BestSellers products={formattedProducts} />

      {/* 4. Craftsmanship & Heritage Feature Strip */}
      <FeatureStrip />

      {/* 5. Curated Visual Collections */}
      <CuratedCollections categories={categories} />

      {/* 6. Testimonials — Approved customer reviews only */}
      <Testimonials testimonials={formattedReviews} />
    </div>
  );
}
