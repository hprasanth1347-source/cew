"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Heart, ShoppingBag, Trash2 } from "lucide-react";
import { useWishlist } from "@/context/WishlistContext";

export default function WishlistPage() {
  const { items, toggleWishlist } = useWishlist();

  return (
    <div className="pt-28 pb-20 bg-[#FAF9F6] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-6 border-b border-[#E7D6C1] mb-8">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            SAVED PIECES
          </span>
          <h1
            className="text-3xl sm:text-4xl font-bold tracking-tight text-[#35221A] uppercase font-serif mt-1"
          >
            MY WISHLIST ({items.length})
          </h1>
        </div>

        {items.length === 0 ? (
          <div className="py-24 text-center flex flex-col items-center justify-center bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-8 max-w-xl mx-auto">
            <Heart className="w-16 h-16 text-[#B89F87] mb-4 stroke-[1]" />
            <h2 className="text-2xl font-bold font-serif text-[#35221A] uppercase tracking-wider mb-2">
              NOTHING SAVED YET
            </h2>
            <p className="text-sm text-[#6B4633] mb-8 max-w-sm">
              Tap the heart icon on any product to save pieces you love for later.
            </p>
            <Link
              href="/shop"
              className="px-8 py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition shadow"
            >
              EXPLORE SHOP →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
            {items.map((item) => (
              <div
                key={item.id}
                className="group flex flex-col justify-between rounded-xl overflow-hidden bg-transparent"
              >
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-[#F1E5D5] p-3 shadow-sm group-hover:shadow-md transition">
                  <Link href={`/products/${item.slug}`} className="block w-full h-full relative overflow-hidden rounded-lg">
                    <Image
                      src={item.imageUrl}
                      alt={item.name}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
                      unoptimized={item.imageUrl.startsWith("data:") || item.imageUrl.startsWith("blob:")}
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </Link>

                  <button
                    onClick={() => toggleWishlist(item.productId)}
                    className="absolute top-4 right-4 z-10 w-8 h-8 rounded-full bg-[#FAF9F6]/80 backdrop-blur-sm flex items-center justify-center text-red-700 hover:scale-110 transition shadow-sm"
                    aria-label="Remove from wishlist"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="pt-4 pb-2 px-1 flex flex-col items-start w-full">
                  <Link
                    href={`/products/${item.slug}`}
                    className="text-sm sm:text-base font-semibold text-[#2B1B14] hover:text-[#6B4633] transition line-clamp-1 mb-1 font-sans"
                  >
                    {item.name}
                  </Link>

                  <div className="flex items-center gap-2.5 mb-4">
                    <span className="text-base font-bold text-[#35221A]">
                      ₹{item.price.toLocaleString("en-IN")}
                    </span>
                    {item.compareAtPrice && item.compareAtPrice > item.price && (
                      <span className="text-sm text-[#8C7B70] line-through font-normal">
                        ₹{item.compareAtPrice.toLocaleString("en-IN")}
                      </span>
                    )}
                  </div>

                  <Link
                    href={`/products/${item.slug}`}
                    className="w-full py-3 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition shadow text-center flex items-center justify-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>SELECT SIZE & BUY</span>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
