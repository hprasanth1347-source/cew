"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import { X, SlidersHorizontal, ChevronDown } from "lucide-react";
import ProductCard from "@/components/ProductCard";
import { ScrollStagger, ScrollStaggerItem } from "@/components/ScrollReveal";
import { ProductItem, ProductCategory, ProductCollection } from "@/types/product";

interface ShopClientViewProps {
  initialProducts: ProductItem[];
  categories: ProductCategory[];
  collections: ProductCollection[];
  pagination: { total: number; page: number; limit: number; totalPages: number };
  activeCategory?: string;
  activeCollection?: string;
  activeSort?: string;
  initialMinPrice?: number;
  initialMaxPrice?: number;
}

export default function ShopClientView({
  initialProducts,
  categories,
  collections,
  pagination,
  activeCategory,
  activeCollection,
  activeSort = "newest",
  initialMinPrice,
  initialMaxPrice,
}: ShopClientViewProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [minPrice, setMinPrice] = useState<string>(
    initialMinPrice !== undefined ? String(initialMinPrice) : ""
  );
  const [maxPrice, setMaxPrice] = useState<string>(
    initialMaxPrice !== undefined ? String(initialMaxPrice) : ""
  );
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  useEffect(() => {
    setMinPrice(initialMinPrice !== undefined ? String(initialMinPrice) : "");
    setMaxPrice(initialMaxPrice !== undefined ? String(initialMaxPrice) : "");
  }, [initialMinPrice, initialMaxPrice]);

  const updateParam = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      params.set(key, value);
    } else {
      params.delete(key);
    }
    params.delete("page");
    router.push(`/shop?${params.toString()}`, { scroll: false });
  };

  const handleApplyPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const params = new URLSearchParams(searchParams.toString());
    if (minPrice) params.set("minPrice", minPrice);
    else params.delete("minPrice");

    if (maxPrice) params.set("maxPrice", maxPrice);
    else params.delete("maxPrice");

    params.delete("page");
    router.push(`/shop?${params.toString()}`, { scroll: false });
  };

  const handleClearFilters = () => {
    setMinPrice("");
    setMaxPrice("");
    router.push("/shop");
  };

  const hasActiveFilters = Boolean(
    activeCategory || activeCollection || searchParams.get("minPrice") || searchParams.get("maxPrice")
  );

  return (
    <div className="w-full">
      {/* Sticky Compact Controls Bar */}
      <div className="sticky top-14 md:top-20 z-20 bg-[#FAF9F6]/95 backdrop-blur-md border-b border-[#D3C4AC]/70 transition-all shadow-sm">
        {/* ── MOBILE CONTROLS (Compact, small size, luxury look) ──── */}
        <div className="block md:hidden">
          {/* Row 1: Full-width scrollable category ribbon */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none px-2.5 py-1.5">
            <button
              onClick={() => updateParam("category", "")}
              className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-colors shrink-0 ${
                !activeCategory
                  ? "bg-[#221610] text-[#FAF9F6] shadow-sm font-bold"
                  : "bg-white/90 border border-[#D3C4AC]/70 text-[#6B5D50] hover:text-[#221610]"
              }`}
            >
              All
            </button>
            {categories.map((c) => {
              const isActive = activeCategory === c.slug;
              return (
                <button
                  key={c.slug}
                  onClick={() => updateParam("category", isActive ? "" : c.slug)}
                  className={`px-2.5 py-1 rounded-full text-[10px] font-mono uppercase tracking-wider transition-colors shrink-0 ${
                    isActive
                      ? "bg-[#221610] text-[#FAF9F6] shadow-sm font-bold"
                      : "bg-white/90 border border-[#D3C4AC]/70 text-[#6B5D50] hover:text-[#221610]"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Row 2: Compact Action Bar (Count + Filter + Sort) */}
          <div className="flex items-center justify-between px-2.5 py-1 border-t border-[#D3C4AC]/30 bg-[#FAF9F6]/40">
            <div className="flex items-center gap-1.5">
              <span className="text-[9.5px] font-mono text-[#8A7A68] uppercase tracking-wider">
                {pagination.total} {pagination.total === 1 ? "Item" : "Items"}
              </span>
              {hasActiveFilters && (
                <button
                  onClick={handleClearFilters}
                  className="text-[9.5px] font-mono text-[#D4AF37] font-bold uppercase hover:underline"
                >
                  Reset (×)
                </button>
              )}
            </div>

            <div className="flex items-center gap-1">
              {/* Filter Button */}
              <button
                onClick={() => setMobileFilterOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white border border-[#D3C4AC] text-[10px] font-mono uppercase text-[#221610] shadow-xs active:scale-95"
              >
                <SlidersHorizontal className="w-2.5 h-2.5 text-[#D4AF37]" />
                <span>Filters</span>
              </button>

              {/* Sort Selector with Custom Chevron */}
              <div className="relative inline-flex items-center">
                <select
                  value={activeSort}
                  onChange={(e) => updateParam("sort", e.target.value)}
                  aria-label="Sort products"
                  className="appearance-none pl-2.5 pr-5 py-0.5 rounded-full bg-white border border-[#D3C4AC] text-[10px] font-mono uppercase text-[#221610] shadow-xs focus:outline-none focus:border-[#221610]"
                >
                  <option value="newest">Newest</option>
                  <option value="popular">Popular</option>
                  <option value="price_asc">Price ↑</option>
                  <option value="price_desc">Price ↓</option>
                </select>
                <ChevronDown className="w-3 h-3 text-[#6B5D50] absolute right-1.5 pointer-events-none" />
              </div>
            </div>
          </div>
        </div>

        {/* ── DESKTOP CONTROLS (Single spacious bar) ───────────────── */}
        <div className="hidden md:flex max-w-7xl mx-auto px-6 lg:px-8 py-2.5 items-center justify-between gap-4">
          {/* Category Navigation Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5 shrink min-w-0">
            <button
              onClick={() => updateParam("category", "")}
              className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider transition-colors shrink-0 ${
                !activeCategory
                  ? "bg-[#221610] text-[#FAF9F6] shadow-sm font-bold"
                  : "bg-white/80 border border-[#D3C4AC]/60 text-[#6B5D50] hover:text-[#221610]"
              }`}
            >
              All Items
            </button>
            {categories.map((c) => {
              const isActive = activeCategory === c.slug;
              return (
                <button
                  key={c.slug}
                  onClick={() => updateParam("category", isActive ? "" : c.slug)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-mono uppercase tracking-wider transition-colors shrink-0 ${
                    isActive
                      ? "bg-[#221610] text-[#FAF9F6] shadow-sm font-bold"
                      : "bg-white/80 border border-[#D3C4AC]/60 text-[#6B5D50] hover:text-[#221610]"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Price Inputs, Sort, Count */}
          <div className="flex items-center gap-3 shrink-0 ml-auto">
            {/* Price Inputs */}
            <form onSubmit={handleApplyPrice} className="hidden 2xl:flex items-center gap-1.5">
              <span className="text-[10px] font-mono text-[#8A7A68]">₹</span>
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-16 px-2 py-1 text-xs font-mono bg-white border border-[#D3C4AC] rounded-full text-[#35221A] focus:outline-none focus:border-[#35221A]"
              />
              <span className="text-[#8A7A68] font-mono text-xs">–</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-16 px-2 py-1 text-xs font-mono bg-white border border-[#D3C4AC] rounded-full text-[#35221A] focus:outline-none focus:border-[#35221A]"
              />
              <button
                type="submit"
                className="px-2.5 py-1 text-xs font-mono tracking-wider uppercase bg-[#35221A] text-[#FAF9F6] rounded-full hover:bg-[#6B4633] transition"
              >
                Go
              </button>
            </form>

            {/* Filter Trigger for < 2xl screens */}
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="2xl:hidden flex items-center gap-1.5 px-3 py-1.5 bg-white border border-[#D3C4AC] rounded-full text-xs font-mono uppercase text-[#35221A] shadow-sm hover:border-[#35221A] transition"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#D4AF37]" />
              <span>Filters</span>
            </button>

            {/* Sort Selector with Custom Chevron */}
            <div className="relative inline-flex items-center">
              <select
                value={activeSort}
                onChange={(e) => updateParam("sort", e.target.value)}
                aria-label="Sort products"
                className="appearance-none pl-3.5 pr-8 py-1.5 text-xs font-mono bg-white text-[#35221A] border border-[#D3C4AC] rounded-full focus:outline-none focus:border-[#35221A] shadow-sm cursor-pointer"
              >
                <option value="newest">Featured / Newest</option>
                <option value="popular">Most Popular</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-[#6B5D50] absolute right-3 pointer-events-none" />
            </div>

            {/* Product Counter */}
            <span className="text-xs font-mono text-[#8A7A68] uppercase whitespace-nowrap pl-2 border-l border-[#D3C4AC]/60">
              {pagination.total} {pagination.total === 1 ? "Item" : "Items"}
            </span>

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="text-xs font-mono text-[#D4AF37] hover:text-[#35221A] underline tracking-wider uppercase font-bold"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Main Grid View */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-16">
        {initialProducts.length === 0 ? (
          <div className="py-24 text-center flex flex-col items-center justify-center bg-[#F7F0E6]/50 rounded-none p-8">
            <p className="text-xs font-mono tracking-[0.3em] uppercase text-[#8A7A68] mb-2">
              SIDZIL ARCHIVE
            </p>
            <h3 className="font-display text-2xl sm:text-3xl font-bold text-[#35221A] mb-3">
              Unable to load products.
            </h3>
            <p className="text-xs font-mono text-[#6B5D50] max-w-sm mb-6">
              No products found matching your current refinement parameters.
            </p>
            <button
              onClick={handleClearFilters}
              className="px-6 py-2.5 bg-[#35221A] text-[#FAF9F6] text-xs font-mono tracking-widest uppercase hover:bg-[#6B4633] transition"
            >
              Try Again / Reset Filters
            </button>
          </div>
        ) : (
          <ScrollStagger staggerDelay={0.12} className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6 lg:gap-8">
            {initialProducts.map((product, idx) => (
              <ScrollStaggerItem key={product.id}>
                <ProductCard
                  id={product.id}
                  name={product.name}
                  slug={product.slug}
                  price={product.price}
                  comparePrice={product.comparePrice ?? product.compareAtPrice}
                  compareAtPrice={product.compareAtPrice}
                  images={product.images}
                  categoryName={product.category?.name}
                  isNew={product.isNew}
                  featured={product.featured}
                  badge={product.badge}
                  colors={product.colors}
                  stock={product.stock}
                  variants={product.variants}
                  priority={idx < 4}
                />
              </ScrollStaggerItem>
            ))}
          </ScrollStagger>
        )}
      </div>

      {/* Mobile Filter Bottom Drawer */}
      <AnimatePresence>
        {mobileFilterOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="w-full bg-[#FAF9F6] rounded-t-2xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto border-t border-[#D3C4AC] pb-safe"
            >
              <div className="flex items-center justify-between pb-4 border-b border-[#D3C4AC] mb-6">
                <div>
                  <span className="text-[10px] font-mono tracking-widest text-[#8A7A68] uppercase">
                    Catalogue Controls
                  </span>
                  <h3 className="font-display text-lg font-bold uppercase text-[#35221A]">
                    Filter & Refine
                  </h3>
                </div>
                <button
                  onClick={() => setMobileFilterOpen(false)}
                  className="p-2 rounded-full bg-[#EFE6D6] text-[#35221A] hover:bg-[#D3C4AC]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Price Filter in Modal */}
              <div className="mb-6">
                <h4 className="text-xs font-mono uppercase tracking-wider text-[#35221A] mb-3">
                  Price Range (₹)
                </h4>
                <div className="flex items-center gap-3">
                  <input
                    type="number"
                    placeholder="Min"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D3C4AC] rounded text-[#35221A]"
                  />
                  <span className="text-[#8A7A68] font-mono">–</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FAF9F6] border border-[#D3C4AC] rounded text-[#35221A]"
                  />
                </div>
              </div>

              {/* Collections if available */}
              {collections.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-xs font-mono uppercase tracking-wider text-[#35221A] mb-3">
                    Collections
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {collections.map((col) => {
                      const isActive = activeCollection === col.slug;
                      return (
                        <button
                          key={col.slug}
                          onClick={() => {
                            updateParam("collection", isActive ? "" : col.slug);
                            setMobileFilterOpen(false);
                          }}
                          className={`text-xs font-mono px-3 py-1.5 rounded border ${isActive
                              ? "bg-[#35221A] text-[#FAF9F6] border-[#35221A]"
                              : "bg-[#FAF9F6] text-[#35221A] border-[#D3C4AC]"
                            }`}
                        >
                          {col.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-3 pt-4 border-t border-[#D3C4AC]">
                <button
                  onClick={() => {
                    handleClearFilters();
                    setMobileFilterOpen(false);
                  }}
                  className="flex-1 py-3 border border-[#35221A] text-xs font-mono uppercase tracking-wider text-[#35221A]"
                >
                  Clear All
                </button>
                <button
                  onClick={(e) => {
                    handleApplyPrice(e);
                    setMobileFilterOpen(false);
                  }}
                  className="flex-1 py-3 bg-[#35221A] text-xs font-mono uppercase tracking-wider text-[#FAF9F6]"
                >
                  Apply Filters
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
