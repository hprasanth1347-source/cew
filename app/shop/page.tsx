import React from "react";
import { getProducts } from "@/server/products";
import { prisma } from "@/lib/prisma";
import ShopClientView from "./ShopClientView";

interface ShopPageProps {
  searchParams: {
    category?: string;
    collection?: string;
    search?: string;
    sort?: string;
    size?: string;
    color?: string;
    minPrice?: string;
    maxPrice?: string;
    page?: string;
  };
}

export const dynamic = "force-dynamic";

export default async function ShopPage({ searchParams }: ShopPageProps) {
  const category = searchParams.category;
  const collection = searchParams.collection;
  const search = searchParams.search;
  const sort =
    searchParams.sort === "popular" ||
      searchParams.sort === "price_asc" ||
      searchParams.sort === "price_desc"
      ? searchParams.sort
      : "newest";
  const size = searchParams.size;
  const color = searchParams.color;
  const minPrice = searchParams.minPrice ? Number(searchParams.minPrice) : undefined;
  const maxPrice = searchParams.maxPrice ? Number(searchParams.maxPrice) : undefined;
  const page = searchParams.page ? Number(searchParams.page) : 1;

  const [productsData, categories, collections] = await Promise.all([
    getProducts({
      category,
      collection,
      search,
      sort,
      size,
      color,
      minPrice,
      maxPrice,
      page,
      limit: 24,
    }),
    prisma.category.findMany({ orderBy: { name: "asc" } }),
    prisma.collection.findMany({ orderBy: { name: "asc" } }),
  ]);

  return (
    <div className="pt-20 bg-[#FAF9F6] min-h-screen">
      {/* Hexson Editorial Hero Banner */}
      <section className="relative w-full h-[44vh] min-h-[340px] max-h-[460px] flex items-center justify-center text-center overflow-hidden border-b border-[#D3C4AC]">
        <div
          className="absolute inset-0 bg-cover bg-center transition-transform duration-1000 scale-105"
          style={{
            backgroundImage:
              "url('https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=2000&q=80')",
          }}
        />
        <div className="absolute inset-0 bg-[#2B1B14]/65 backdrop-blur-[1px]" />

        <div className="relative z-10 max-w-2xl px-6 flex flex-col items-center">
          <p className="text-[11px] font-mono tracking-[0.35em] text-[#EFE6D6]/85 uppercase mb-3">
            SIDZIL ARCHIVE / 2026
          </p>
          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-bold text-[#FAF9F6] tracking-tight mb-3">
            {category
              ? category.replace("-", " ")
              : collection
                ? collection.replace("-", " ")
                : "The Shop"}
          </h1>
          <p className="text-xs sm:text-sm font-mono text-[#EFE6D6]/80 max-w-lg leading-relaxed">
            Minimalist silhouettes engineered with architectural precision and expressive storytelling.
          </p>
        </div>
      </section>

      {/* Main Interactive Shop Controls and Grid */}
      <React.Suspense
        fallback={
          <div className="py-24 text-center text-xs font-mono text-[#8A7A68]">
            Loading SIDZIL Catalogue...
          </div>
        }
      >
        <ShopClientView
          initialProducts={productsData.products as unknown as import("@/types/product").ProductItem[]}
          categories={categories}
          collections={collections}
          pagination={productsData.pagination}
          activeCategory={category}
          activeCollection={collection}
          activeSort={sort}
          initialMinPrice={minPrice}
          initialMaxPrice={maxPrice}
        />
      </React.Suspense>
    </div>
  );
}
