"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Trash2, ShoppingBag } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useCart } from "@/context/CartContext";

interface VariantInfo {
  id: string;
  size: string;
  color: string;
  price: number;
  stock: number;
}

interface WishlistCardProps {
  item: {
    id: string;
    productId: string;
    name: string;
    slug: string;
    price: number;
    compareAtPrice?: number | null;
    imageUrl?: string;
    inStock: boolean;
    variants?: VariantInfo[];
  };
  onRemove: (id: string) => void;
  onMovedToCart?: () => void;
}

export default function WishlistCard({
  item,
  onRemove,
  onMovedToCart,
}: WishlistCardProps) {
  const { success, error } = useToast();
  const { refreshCart } = useCart();
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    item.variants?.find((v) => v.stock > 0)?.id || item.variants?.[0]?.id || ""
  );
  const [isMoving, setIsMoving] = useState(false);

  const handleMoveToCart = async () => {
    if (!item.inStock) {
      error("This piece is currently unavailable.");
      return;
    }

    setIsMoving(true);
    try {
      const res = await fetch(`/api/me/wishlist/${item.id}/move-to-cart`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ variantId: selectedVariantId }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        success(data.message || "Moved to shopping bag.");
        await refreshCart();
        if (onMovedToCart) onMovedToCart();
        else onRemove(item.id);
      } else {
        error(data.message || "Could not move to cart.");
      }
    } catch {
      error("Network error. Please try again.");
    } finally {
      setIsMoving(false);
    }
  };

  return (
    <div className="relative group rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] overflow-hidden flex flex-col justify-between transition-all duration-300 hover:shadow-md hover:border-[#6B4633]">
      {/* Product Image */}
      <div className="relative w-full aspect-[3/4] bg-[#FAF9F6] overflow-hidden">
        <Link href={`/products/${item.slug}`} className="block w-full h-full">
          {item.imageUrl ? (
            <Image
              src={item.imageUrl}
              alt={item.name}
              fill
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              className="object-cover group-hover:scale-105 transition-transform duration-500"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-[#B89F87] font-mono text-xs">
              NO IMAGE
            </div>
          )}
        </Link>

        {/* Remove Button */}
        <button
          onClick={() => onRemove(item.id)}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 backdrop-blur text-[#6B4633] hover:text-[#991B1B] hover:bg-white flex items-center justify-center shadow transition active:scale-90"
          aria-label="Remove from wishlist"
          title="Remove from wishlist"
        >
          <Trash2 className="w-4 h-4 stroke-[1.75]" />
        </button>

        {/* Stock Badge */}
        {!item.inStock && (
          <div className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur text-white text-[9px] font-mono tracking-wider uppercase font-semibold">
            Currently Unavailable
          </div>
        )}
      </div>

      {/* Details */}
      <div className="p-4 sm:p-5 flex flex-col justify-between flex-1 gap-3">
        <div>
          <Link href={`/products/${item.slug}`}>
            <h3 className="text-xs sm:text-sm font-bold text-[#35221A] line-clamp-1 hover:text-[#6B4633] transition">
              {item.name}
            </h3>
          </Link>

          <div className="flex items-center gap-2 mt-1">
            <span className="text-sm font-black text-[#35221A] font-mono">
              ₹{item.price.toLocaleString("en-IN")}
            </span>
            {item.compareAtPrice && item.compareAtPrice > item.price && (
              <span className="text-xs text-[#8C7B70] line-through font-mono">
                ₹{item.compareAtPrice.toLocaleString("en-IN")}
              </span>
            )}
          </div>
        </div>

        {/* Size Selection (if multiple variants) */}
        {item.variants && item.variants.length > 1 && item.inStock && (
          <div className="flex items-center gap-1.5 flex-wrap">
            {item.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                disabled={v.stock <= 0}
                onClick={() => setSelectedVariantId(v.id)}
                className={`px-2 py-1 rounded text-[10px] font-mono font-bold uppercase transition ${
                  selectedVariantId === v.id
                    ? "bg-[#35221A] text-[#FAF9F6]"
                    : v.stock > 0
                    ? "bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23] hover:border-[#35221A]"
                    : "opacity-40 line-through bg-gray-100 text-gray-400 cursor-not-allowed"
                }`}
              >
                {v.size}
              </button>
            ))}
          </div>
        )}

        {/* Add/Move to Bag Button */}
        <button
          onClick={handleMoveToCart}
          disabled={!item.inStock || isMoving}
          className={`w-full py-2.5 rounded-full text-xs font-mono font-bold tracking-wider uppercase flex items-center justify-center gap-1.5 transition active:scale-95 shadow-sm ${
            item.inStock
              ? "bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6]"
              : "bg-[#EFE5D8] text-[#8C7B70] cursor-not-allowed"
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          <span>{isMoving ? "Moving..." : item.inStock ? "Move to Bag" : "Unavailable"}</span>
        </button>
      </div>
    </div>
  );
}
