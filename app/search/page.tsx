"use client";

import React, { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import QuickViewModal from "@/components/QuickViewModal";
import { ProductCardData } from "@/components/BestSellers";

function SearchContent() {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQuery);
  const [debouncedQuery, setDebouncedQuery] = useState(initialQuery);
  const [products, setProducts] = useState<ProductCardData[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedQuickView, setSelectedQuickView] = useState<ProductCardData | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query);
    }, 300);
    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const fetchResults = async () => {
      if (!debouncedQuery.trim()) {
        setProducts([]);
        return;
      }
      setLoading(true);
      try {
        const res = await fetch(`/api/products?search=${encodeURIComponent(debouncedQuery)}&limit=12`);
        if (res.ok) {
          const json = await res.json();
          setProducts(json.data.products || []);
        }
      } catch {
        // quiet fallback
      } finally {
        setLoading(false);
      }
    };

    fetchResults();
  }, [debouncedQuery]);

  return (
    <div className="pt-28 pb-20 bg-[#FAF9F6] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Search Input Bar */}
        <div className="max-w-2xl mx-auto mb-12 text-center">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            FIND YOUR PIECE
          </span>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-[#35221A] uppercase font-serif mt-1 mb-6"
          >
            SEARCH THE SIDZIL ARCHIVE
          </h1>

          <div className="relative flex items-center">
            <Search className="w-5 h-5 text-[#8C7B70] absolute left-4" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by product name, SKU, category (e.g. Hoodie, Cargo, Varsity)..."
              className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-full pl-12 pr-4 py-3.5 text-sm text-[#35221A] placeholder-[#8C7B70] focus:outline-none focus:ring-2 focus:ring-[#6B4633] shadow-inner"
              autoFocus
            />
          </div>
        </div>

        {/* Results or Empty State */}
        {loading ? (
          <div className="py-20 text-center text-sm text-[#6B4633]">
            Searching through the SIDZIL catalogue...
          </div>
        ) : debouncedQuery && products.length === 0 ? (
          <div className="py-20 text-center flex flex-col items-center justify-center bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-8 max-w-md mx-auto">
            <h2 className="text-xl font-bold font-serif text-[#35221A] uppercase tracking-wider mb-2">
              NO STORIES FOUND
            </h2>
            <p className="text-xs text-[#6B4633] mb-6">
              Try searching with another keyword like &quot;hoodie&quot;, &quot;cargo&quot;, or &quot;tee&quot;.
            </p>
            <Link
              href="/shop"
              className="px-6 py-2.5 bg-[#4B2F23] text-[#FAF9F6] rounded-full text-xs font-bold uppercase tracking-wider"
            >
              Browse All Products
            </Link>
          </div>
        ) : (
          <div>
            {debouncedQuery && (
              <p className="text-xs text-[#6B4633] mb-6">
                Found {products.length} results for &ldquo;{debouncedQuery}&rdquo;
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
              {products.map((p) => {
                const primaryImg = p.images[0]?.url || "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=800&q=80";

                return (
                  <div key={p.id} className="group flex flex-col justify-between rounded-xl overflow-hidden">
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#F1E5D5] p-3 shadow-sm group-hover:shadow-md transition">
                      <Link href={`/products/${p.slug}`} className="block w-full h-full relative overflow-hidden rounded-lg">
                        <Image
                          src={primaryImg}
                          alt={p.name}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                          unoptimized={primaryImg.startsWith("data:") || primaryImg.startsWith("blob:")}
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>

                      <button
                        onClick={() => setSelectedQuickView(p)}
                        className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 bg-[#35221A]/80 hover:bg-[#35221A] text-[#FAF9F6] text-xs font-semibold px-4 py-1.5 rounded-full opacity-0 group-hover:opacity-100 transition shadow"
                      >
                        Quick View
                      </button>
                    </div>

                    <div className="pt-4 pb-2 px-1 flex flex-col items-start w-full">
                      <Link
                        href={`/products/${p.slug}`}
                        className="text-sm font-semibold text-[#2B1B14] hover:text-[#6B4633] transition line-clamp-1 mb-1 font-sans"
                      >
                        {p.name}
                      </Link>
                      <span className="text-base font-bold text-[#35221A] mb-3">
                        ₹{p.price.toLocaleString("en-IN")}
                      </span>

                      <Link
                        href={`/products/${p.slug}`}
                        className="w-full py-2.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition text-center"
                      >
                        VIEW STORY →
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {selectedQuickView && (
        <QuickViewModal
          product={selectedQuickView}
          onClose={() => setSelectedQuickView(null)}
        />
      )}
    </div>
  );
}

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div className="pt-32 pb-20 bg-[#FAF9F6] min-h-screen text-center text-[#B89F87]">
          Loading search catalog...
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
