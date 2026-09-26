"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { X, ArrowUpDown, Filter } from "lucide-react";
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
      <div className="sticky top-16 md:top-20 z-20 bg-[#EFE6D6]/95 backdrop-blur-md border-b border-[#D3C4AC] transition-all">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex items-center justify-between gap-3 flex-nowrap">
          {/* Category Navigation Pills (Single Row, Scrollable) */}
          <div className="flex items-center gap-1 overflow-x-auto scrollbar-none py-0.5 flex-nowrap shrink min-w-0">
            <button
              onClick={() => updateParam("category", "")}
              className={`relative px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono uppercase tracking-wider transition-colors duration-200 shrink-0 ${
                !activeCategory
                  ? "text-[#FFF9F1] bg-[#35221A]"
                  : "text-[#6B5D50] hover:text-[#35221A] hover:bg-[#E2D4BF]"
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
                  className={`relative px-3 py-1 rounded-full text-[10px] sm:text-[11px] font-mono uppercase tracking-wider transition-colors duration-200 shrink-0 ${
                    isActive
                      ? "text-[#FFF9F1] bg-[#35221A]"
                      : "text-[#6B5D50] hover:text-[#35221A] hover:bg-[#E2D4BF]"
                  }`}
                >
                  {c.name}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Slim Price Inputs, Sort Dropdown & Product Count */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0 ml-auto">
            {/* Desktop Numeric Price Filter Inputs */}
            <form onSubmit={handleApplyPrice} className="hidden 2xl:flex items-center gap-1.5">
              <span className="text-[10px] font-mono text-[#8A7A68] uppercase">₹</span>
              <input
                type="number"
                placeholder="Min"
                value={minPrice}
                onChange={(e) => setMinPrice(e.target.value)}
                className="w-14 px-1.5 py-0.5 text-[10px] font-mono bg-[#FFF9F1] border border-[#D3C4AC] rounded text-[#35221A] focus:outline-none focus:border-[#35221A]"
              />
              <span className="text-[#8A7A68] font-mono text-[10px]">–</span>
              <input
                type="number"
                placeholder="Max"
                value={maxPrice}
                onChange={(e) => setMaxPrice(e.target.value)}
                className="w-14 px-1.5 py-0.5 text-[10px] font-mono bg-[#FFF9F1] border border-[#D3C4AC] rounded text-[#35221A] focus:outline-none focus:border-[#35221A]"
              />
              <button
                type="submit"
                className="px-2 py-0.5 text-[10px] font-mono tracking-wider uppercase bg-[#35221A] text-[#FFF9F1] rounded hover:bg-[#6B4633] transition"
              >
                Go
              </button>
            </form>

            {/* Mobile / Compact Filter Trigger */}
            <button
              onClick={() => setMobileFilterOpen(true)}
              className="2xl:hidden flex items-center gap-1 px-2.5 py-1 bg-[#FFF9F1] border border-[#D3C4AC] rounded text-[10px] sm:text-[11px] font-mono uppercase text-[#35221A]"
            >
              <Filter className="w-3 h-3" />
              <span>Filters</span>
            </button>

            {/* Sort Selector */}
            <div className="flex items-center gap-1">
              <ArrowUpDown className="w-3 h-3 text-[#8A7A68] hidden sm:block" />
              <select
                value={activeSort}
                onChange={(e) => updateParam("sort", e.target.value)}
                aria-label="Sort products"
                className="text-[10px] sm:text-[11px] font-mono bg-[#FFF9F1] text-[#35221A] border border-[#D3C4AC] rounded px-2 py-1 focus:outline-none focus:border-[#35221A]"
              >
                <option value="newest">Featured / Newest</option>
                <option value="popular">Most Popular</option>
                <option value="price_asc">Price: Low → High</option>
                <option value="price_desc">Price: High → Low</option>
              </select>
            </div>

            {/* Product Counter */}
            <span className="text-[10px] sm:text-[11px] font-mono text-[#8A7A68] uppercase whitespace-nowrap pl-1.5 border-l border-[#D3C4AC] hidden sm:inline-block">
              {pagination.total} {pagination.total === 1 ? "Item" : "Items"}
            </span>

            {hasActiveFilters && (
              <button
                onClick={handleClearFilters}
                className="text-[10px] font-mono text-[#8A7A68] hover:text-[#35221A] underline tracking-wider uppercase"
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
              className="px-6 py-2.5 bg-[#35221A] text-[#FFF9F1] text-xs font-mono tracking-widest uppercase hover:bg-[#6B4633] transition"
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
              className="w-full bg-[#FFF9F1] rounded-t-2xl p-6 shadow-2xl max-h-[85vh] overflow-y-auto border-t border-[#D3C4AC]"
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
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FFF9F1] border border-[#D3C4AC] rounded text-[#35221A]"
                  />
                  <span className="text-[#8A7A68] font-mono">–</span>
                  <input
                    type="number"
                    placeholder="Max"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-[#FFF9F1] border border-[#D3C4AC] rounded text-[#35221A]"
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
                          className={`text-xs font-mono px-3 py-1.5 rounded border ${
                            isActive
                              ? "bg-[#35221A] text-[#FFF9F1] border-[#35221A]"
                              : "bg-[#FFF9F1] text-[#35221A] border-[#D3C4AC]"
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
                  className="flex-1 py-3 bg-[#35221A] text-xs font-mono uppercase tracking-wider text-[#FFF9F1]"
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
