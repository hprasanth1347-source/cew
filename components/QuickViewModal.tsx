"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, AnimatePresence } from "motion/react";
import { X, ShoppingBag } from "lucide-react";
import { ProductCardData } from "./BestSellers";
import { useCart } from "@/context/CartContext";

interface QuickViewModalProps {
  product: ProductCardData;
  onClose: () => void;
}

export default function QuickViewModal({ product, onClose }: QuickViewModalProps) {
  const { addToCart } = useCart();
  const [selectedSize, setSelectedSize] = useState<string>(
    product.variants[0]?.size || "M"
  );
  const [selectedColor, setSelectedColor] = useState<string>(
    product.variants[0]?.color || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [adding, setAdding] = useState(false);

  // Available unique sizes and colors
  const sizes = Array.from(new Set(product.variants.map((v) => v.size)));
  const colors = Array.from(new Set(product.variants.map((v) => v.color)));

  const matchedVariant = product.variants.find(
    (v) => v.size === selectedSize && (colors.length <= 1 || v.color === selectedColor)
  ) || product.variants[0];

  const handleAddToCart = async () => {
    if (!matchedVariant) return;
    setAdding(true);
    await addToCart(matchedVariant.id, quantity);
    setAdding(false);
    onClose();
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60 backdrop-blur-sm">
        {/* Backdrop click to close */}
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 15 }}
          transition={{ duration: 0.25 }}
          className="relative z-10 w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-[#FAF9F6] rounded-2xl shadow-2xl border border-[#E7D6C1] grid grid-cols-1 md:grid-cols-2"
        >
          {/* Close button */}
          <button
            onClick={onClose}
            className="absolute top-4 right-4 z-20 w-8 h-8 rounded-full bg-[#E7D6C1] flex items-center justify-center text-[#35221A] hover:bg-[#6B4633] hover:text-[#FAF9F6] transition"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Left: Product Image */}
          <div className="bg-[#F1E5D5] p-6 flex items-center justify-center">
            {product.images[0]?.url ? (
              <div className="relative w-full h-72 sm:h-80">
                <Image
                  src={product.images[0].url}
                  alt={product.name}
                  fill
                  sizes="(max-width: 768px) 100vw, 384px"
                  unoptimized={
                    product.images[0].url.startsWith("data:") ||
                    product.images[0].url.startsWith("blob:")
                  }
                  className="object-contain rounded-lg mix-blend-multiply"
                />
              </div>
            ) : (
              <div className="w-full h-72 flex items-center justify-center text-xs font-mono text-[#8A7A68] uppercase tracking-widest">
                No Image
              </div>
            )}
          </div>

          {/* Right: Details & Options */}
          <div className="p-6 sm:p-8 flex flex-col justify-between">
            <div>
              <span className="text-xs font-bold tracking-widest text-[#6B4633] uppercase">
                SIDZIL EXCLUSIVE
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-[#35221A] mt-1 mb-2 font-serif">
                {product.name}
              </h2>

              <div className="flex items-center gap-3 mb-6">
                <span className="text-xl font-bold text-[#35221A]">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <span className="text-sm text-[#8C7B70] line-through">
                    ₹{product.compareAtPrice.toLocaleString("en-IN")}
                  </span>
                )}
              </div>

              {/* Color Selector */}
              {colors.length > 1 && (
                <div className="mb-4">
                  <span className="text-xs font-semibold text-[#6B4633] uppercase tracking-wider block mb-2">
                    Color: {selectedColor}
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {colors.map((c) => (
                      <button
                        key={c}
                        onClick={() => setSelectedColor(c)}
                        className={`text-xs px-3 py-1.5 rounded-full border transition ${
                          selectedColor === c
                            ? "bg-[#35221A] text-[#FAF9F6] border-[#35221A]"
                            : "bg-[#FAF9F6] text-[#35221A] border-[#B89F87] hover:border-[#35221A]"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Size Selector */}
              <div className="mb-6">
                <span className="text-xs font-semibold text-[#6B4633] uppercase tracking-wider block mb-2">
                  Select Size: {selectedSize}
                </span>
                <div className="flex flex-wrap gap-2">
                  {sizes.map((s) => (
                    <button
                      key={s}
                      onClick={() => setSelectedSize(s)}
                      className={`w-10 h-10 rounded-lg text-xs font-bold transition flex items-center justify-center border ${
                        selectedSize === s
                          ? "bg-[#4B2F23] text-[#FAF9F6] border-[#4B2F23]"
                          : "bg-[#F7F0E6] text-[#35221A] border-[#E7D6C1] hover:border-[#6B4633]"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              {/* Quantity */}
              <div className="flex items-center gap-4 mb-6">
                <span className="text-xs font-semibold text-[#6B4633] uppercase tracking-wider">
                  Quantity:
                </span>
                <div className="flex items-center border border-[#B89F87] rounded-lg overflow-hidden bg-[#FAF9F6]">
                  <button
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1 text-[#35221A] hover:bg-[#E7D6C1] transition"
                  >
                    -
                  </button>
                  <span className="px-3 py-1 text-sm font-semibold text-[#35221A]">
                    {quantity}
                  </span>
                  <button
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3 py-1 text-[#35221A] hover:bg-[#E7D6C1] transition"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col gap-3">
              <button
                onClick={handleAddToCart}
                disabled={adding}
                className="w-full py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-sm font-bold tracking-widest uppercase rounded-full transition shadow-md flex items-center justify-center gap-2"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{adding ? "ADDING..." : "ADD TO CART"}</span>
              </button>

              <Link
                href={`/products/${product.slug}`}
                className="text-xs text-center text-[#6B4633] hover:text-[#35221A] underline tracking-wider uppercase font-semibold"
              >
                View Full Product Story →
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
