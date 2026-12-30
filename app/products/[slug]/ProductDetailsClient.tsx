"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "motion/react";
import {
  Heart,
  ShoppingBag,
  Zap,
  Truck,
  RotateCcw,
  ShieldCheck,
  Star,
  Ruler,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import SizeGuideModal from "@/components/SizeGuideModal";
import ProductCard from "@/components/ProductCard";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "@/components/ScrollReveal";
import { ProductItem, ProductVariant, ProductImage, ProductReview } from "@/types/product";

interface ProductDetailsClientProps {
  product: ProductItem;
  relatedProducts?: ProductItem[];
}

export default function ProductDetailsClient({
  product,
  relatedProducts = [],
}: ProductDetailsClientProps) {
  const router = useRouter();
  const { addToCart } = useCart();
  const { isInWishlist, toggleWishlist } = useWishlist();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string>(
    product.variants[0]?.size || "M"
  );
  const [selectedColor, setSelectedColor] = useState<string>(
    product.variants[0]?.color || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [addingToCart, setAddingToCart] = useState(false);
  const [buyingNow, setBuyingNow] = useState(false);
  const [sizeGuideOpen, setSizeGuideOpen] = useState(false);

  // Accordion state (Hexson pattern)
  const [openAccordion, setOpenAccordion] = useState<string | null>("story");

  // Review submission state
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewList, setReviewList] = useState(product.reviews || []);
  const [showMobileStickyBar, setShowMobileStickyBar] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      // Trigger sticky bar once user scrolls past initial product viewport (400px)
      setShowMobileStickyBar(window.scrollY > 400);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const isSaved = isInWishlist(product.id);

  const sizes = Array.from(new Set(product.variants.map((v) => v.size)));
  const colors = Array.from(new Set(product.variants.map((v) => v.color)));

  const matchedVariant =
    product.variants.find(
      (v) =>
        v.size === selectedSize && (colors.length <= 1 || v.color === selectedColor)
    ) || product.variants[0];

  const handleAddToCart = async () => {
    if (!matchedVariant) return;
    setAddingToCart(true);
    try {
      await addToCart(matchedVariant.id, quantity);
      showToast(`Added ${product.name} to cart`, "success");
    } catch {
      showToast("Failed to add to cart", "error");
    } finally {
      setAddingToCart(false);
    }
  };

  const handleBuyNow = async () => {
    if (!matchedVariant) return;
    setBuyingNow(true);
    try {
      const ok = await addToCart(matchedVariant.id, quantity);
      if (ok) {
        router.push("/checkout");
      }
    } catch {
      showToast("Could not prepare 1-click checkout", "error");
    } finally {
      setBuyingNow(false);
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      showToast("Please sign in to submit a verified purchase review.", "error");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          rating: reviewRating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        showToast(json.message || "Failed to submit review", "error");
      } else {
        showToast("Review submitted! Thank you for sharing your story.", "success");
        setReviewList([json.data.review, ...reviewList]);
        setReviewTitle("");
        setReviewComment("");
      }
    } catch {
      showToast("Network error submitting review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [
        {
          url: "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=1000&q=80",
          alt: product.name,
        },
      ];

  const discountPercent =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : null;

  const toggleAccordion = (id: string) => {
    setOpenAccordion((prev) => (prev === id ? null : id));
  };

  return (
    <div className="w-full pb-16 sm:pb-0">
      {/* Hexson Monospace Breadcrumbs Strip */}
      <nav aria-label="Breadcrumb" className="bg-[#FAF9F6] border-b border-[#D3C4AC]/60 py-3.5 px-4 sm:px-8">
        <div className="max-w-7xl mx-auto flex items-center gap-2 text-[10px] font-mono tracking-widest text-[#8A7A68] uppercase overflow-x-auto whitespace-nowrap">
          <Link href="/" className="hover:text-[#35221A] transition-colors">
            Home
          </Link>
          <span>/</span>
          <Link href="/shop" className="hover:text-[#35221A] transition-colors">
            Shop
          </Link>
          {product.category && (
            <>
              <span>/</span>
              <Link
                href={`/shop?category=${product.category.slug}`}
                className="hover:text-[#35221A] transition-colors"
              >
                {product.category.name}
              </Link>
            </>
          )}
          <span>/</span>
          <span className="text-[#35221A] font-semibold">{product.name}</span>
        </div>
      </nav>

      {/* Main Product Presentation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 md:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* Left Column: Hexson 3:4 Gallery with Vertical Thumbnails */}
          <div className="lg:col-span-7 flex flex-col-reverse sm:flex-row gap-4">
            {/* Vertical Thumbnail Strip on Desktop */}
            {images.length > 1 && (
              <div className="flex sm:flex-col gap-3 overflow-x-auto sm:overflow-y-auto max-h-[640px] scrollbar-none shrink-0 py-1">
                {images.map((img: ProductImage, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImageIndex(idx)}
                    className={`relative w-16 h-20 sm:w-20 sm:h-28 overflow-hidden bg-[#E8DFD1] border transition-all duration-200 shrink-0 ${activeImageIndex === idx
                        ? "border-2 border-[#35221A] shadow-md scale-102"
                        : "border-[#D3C4AC] opacity-75 hover:opacity-100"
                      }`}
                  >
                    <Image
                      src={img.url}
                      alt={img.alt || product.name}
                      fill
                      sizes="80px"
                      unoptimized={img.url.startsWith("data:") || img.url.startsWith("blob:")}
                      className="object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main Image Viewport with Smooth Hover Zoom */}
            <div className="flex-1 aspect-[3/4] relative overflow-hidden bg-[#E8DFD1] border border-[#D3C4AC] group shadow-sm">
              <motion.img
                key={activeImageIndex}
                initial={{ opacity: 0.8 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3 }}
                src={images[activeImageIndex]?.url}
                alt={product.name}
                className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />

              {/* Tag Badge */}
              <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 pointer-events-none">
                {product.isNew && (
                  <span className="bg-[#35221A] text-[#FAF9F6] text-[10px] font-mono tracking-widest uppercase px-2.5 py-1">
                    NEW RELEASE
                  </span>
                )}
                {discountPercent && (
                  <span className="bg-[#A3543F] text-[#FAF9F6] text-[10px] font-mono tracking-widest uppercase px-2.5 py-1">
                    -{discountPercent}%
                  </span>
                )}
              </div>

              {/* Wishlist Button */}
              <button
                onClick={() => toggleWishlist(product.id)}
                className="absolute top-4 right-4 z-10 w-9 h-9 rounded-full bg-[#FAF9F6]/90 backdrop-blur-sm flex items-center justify-center text-[#35221A] hover:text-red-700 hover:scale-110 transition shadow-sm"
                aria-label={isSaved ? "Remove from wishlist" : "Add to wishlist"}
              >
                <Heart className={`w-4 h-4 ${isSaved ? "fill-red-700 text-red-700" : ""}`} />
              </button>

              {/* Mobile swipe dot indicators */}
              {images.length > 1 && (
                <div className="sm:hidden absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-10 bg-black/30 backdrop-blur-sm px-2.5 py-1 rounded-full">
                  {images.map((_: ProductImage, idx: number) => (
                    <div
                      key={idx}
                      className={`w-1.5 h-1.5 rounded-full transition-all ${activeImageIndex === idx ? "bg-[#FAF9F6] w-3" : "bg-[#FAF9F6]/50"
                        }`}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Hexson Sticky Product Specs & Actions */}
          <div className="lg:col-span-5 md:sticky md:top-28 space-y-6">
            <div className="border-b border-[#D3C4AC] pb-6">
              <span className="text-[11px] font-mono tracking-[0.3em] uppercase text-[#6B4633] block mb-2">
                {product.category?.name || "SIDZIL ARCHIVE"} • SKU: {product.sku}
              </span>

              <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold text-[#35221A] leading-[1.1] mb-3">
                {product.name}
              </h1>

              {/* Star Rating Strip */}
              <div className="flex items-center gap-3 mb-4">
                {product.reviewCount > 0 ? (
                  <>
                    <div className="flex items-center text-[#6B4633]">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < Math.round(product.avgRating)
                              ? "fill-[#6B4633]"
                              : "text-[#D3C4AC]"
                          }`}
                        />
                      ))}
                    </div>
                    <span className="text-xs font-mono font-bold text-[#35221A]">
                      {product.avgRating} / 5.0
                    </span>
                    <span className="text-xs font-mono text-[#8A7A68]">
                      ({product.reviewCount} customer {product.reviewCount === 1 ? "review" : "reviews"})
                    </span>
                  </>
                ) : (
                  <span className="text-xs font-mono text-[#8A7A68]">
                    No customer reviews yet
                  </span>
                )}
              </div>

              {/* Price Details */}
              <div className="flex items-baseline gap-3">
                <span className="text-2xl sm:text-3xl font-mono font-bold text-[#6B4633]">
                  ₹{product.price.toLocaleString("en-IN")}
                </span>
                {product.compareAtPrice && product.compareAtPrice > product.price && (
                  <>
                    <span className="text-base font-mono text-[#8A7A68] line-through">
                      ₹{product.compareAtPrice.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[10px] font-mono text-[#A3543F] border border-[#A3543F]/30 bg-[#A3543F]/10 px-2 py-0.5 uppercase tracking-wider">
                      Save ₹{(product.compareAtPrice - product.price).toLocaleString("en-IN")}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] font-mono text-[#8A7A68] mt-1.5">
                Inclusive of all taxes. Free shipping on all orders above ₹1,499.
              </p>
            </div>

            {/* Inventory Status Alert matching Hexson */}
            <div className="p-3 bg-[#EFE6D6]/70 border border-[#D3C4AC] rounded flex items-center justify-between text-xs font-mono text-[#35221A]">
              <div className="flex items-center gap-2">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-600" />
                </span>
                <span>In Stock • Ready to dispatch within 24 hours</span>
              </div>
              {matchedVariant && matchedVariant.stock <= 8 && (
                <span className="text-[#A3543F] font-bold">Only {matchedVariant.stock} left</span>
              )}
            </div>

            {/* Color Selector */}
            {colors.length > 1 && (
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-[#35221A] block mb-2">
                  Color: <span className="font-bold">{selectedColor}</span>
                </span>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c: string) => (
                    <button
                      key={c}
                      onClick={() => setSelectedColor(c)}
                      className={`text-xs font-mono px-3.5 py-1.5 border transition ${selectedColor === c
                          ? "bg-[#35221A] text-[#FAF9F6] border-[#35221A]"
                          : "bg-[#FAF9F6] text-[#35221A] border-[#D3C4AC] hover:border-[#35221A]"
                        }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size Selector with Size Guide Link */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs font-mono uppercase tracking-wider text-[#35221A]">
                  Select Size: <span className="font-bold">{selectedSize}</span>
                </span>
                <button
                  onClick={() => setSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-[11px] font-mono text-[#6B4633] hover:text-[#35221A] underline"
                >
                  <Ruler className="w-3.5 h-3.5" /> Size Guide
                </button>
              </div>

              <div className="grid grid-cols-6 gap-2">
                {sizes.map((s: string) => {
                  const variantForSize = product.variants.find(
                    (v: ProductVariant) => v.size === s && (colors.length <= 1 || v.color === selectedColor)
                  );
                  const isOutOfStock = !variantForSize || variantForSize.stock <= 0;

                  return (
                    <button
                      key={s}
                      disabled={isOutOfStock}
                      onClick={() => setSelectedSize(s)}
                      className={`py-3 text-xs font-mono font-bold transition flex items-center justify-center border ${selectedSize === s
                          ? "bg-[#35221A] text-[#FAF9F6] border-[#35221A]"
                          : isOutOfStock
                            ? "bg-[#EFE6D6]/40 text-[#8A7A68] border-[#D3C4AC] cursor-not-allowed line-through"
                            : "bg-[#FAF9F6] text-[#35221A] border-[#D3C4AC] hover:border-[#35221A]"
                        }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quantity Selector */}
            <div className="flex items-center gap-4">
              <span className="text-xs font-mono uppercase tracking-wider text-[#35221A]">
                Quantity:
              </span>
              <div className="flex items-center border border-[#D3C4AC] bg-[#FAF9F6] font-mono text-xs">
                <button
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="px-3.5 py-1.5 text-[#35221A] hover:bg-[#EFE6D6] transition"
                >
                  –
                </button>
                <span className="px-4 py-1.5 font-bold text-[#35221A] border-x border-[#D3C4AC]">
                  {quantity}
                </span>
                <button
                  onClick={() => setQuantity((q) => q + 1)}
                  className="px-3.5 py-1.5 text-[#35221A] hover:bg-[#EFE6D6] transition"
                >
                  +
                </button>
              </div>
            </div>

            {/* Action Buttons matching Hexson */}
            <div className="flex flex-col gap-3 pt-2">
              <button
                onClick={handleAddToCart}
                disabled={addingToCart || !matchedVariant || matchedVariant.stock <= 0}
                className="w-full py-4 bg-[#6B4633] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-mono tracking-[0.2em] uppercase transition-colors duration-300 disabled:opacity-50 flex items-center justify-center gap-2 shadow"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>{addingToCart ? "ADDING TO CART..." : "ADD TO CART"}</span>
              </button>

              <button
                onClick={handleBuyNow}
                disabled={buyingNow || !matchedVariant || matchedVariant.stock <= 0}
                className="w-full py-4 border border-[#35221A] text-[#35221A] hover:bg-[#35221A] hover:text-[#FAF9F6] text-xs font-mono tracking-[0.2em] uppercase transition-colors duration-300 disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Zap className="w-4 h-4" />
                <span>{buyingNow ? "PREPARING CHECKOUT..." : "BUY NOW WITH 1-CLICK"}</span>
              </button>
            </div>

            {/* 3 Perks Banner */}
            <div className="grid grid-cols-3 gap-2 py-4 border-y border-[#D3C4AC] text-center text-[10px] font-mono text-[#6B5D50]">
              <div className="flex flex-col items-center">
                <Truck className="w-4 h-4 text-[#6B4633] mb-1" />
                <span>Pan-India Express</span>
              </div>
              <div className="flex flex-col items-center">
                <RotateCcw className="w-4 h-4 text-[#6B4633] mb-1" />
                <span>7-Day Returns</span>
              </div>
              <div className="flex flex-col items-center">
                <ShieldCheck className="w-4 h-4 text-[#6B4633] mb-1" />
                <span>100% Authentic</span>
              </div>
            </div>

            {/* Hexson Collapsible Accordions */}
            <div className="divide-y divide-[#D3C4AC] border-b border-[#D3C4AC]">
              {/* Product Details & Cut */}
              <div>
                <button
                  onClick={() => toggleAccordion("story")}
                  className="w-full py-4 flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#121214] text-left hover:text-[#C85A32] transition"
                >
                  <span>Product Details & Cut</span>
                  {openAccordion === "story" ? (
                    <ChevronUp className="w-4 h-4 text-[#8E8B82]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8E8B82]" />
                  )}
                </button>
                <AnimatePresence>
                  {openAccordion === "story" && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden pb-4 text-xs font-sans text-[#686660] leading-relaxed space-y-2"
                    >
                      <p>{product.description}</p>
                      <ul className="list-disc pl-4 space-y-1 font-mono text-[11px] text-[#121214]">
                        <li>Custom dropped-shoulder silhouette with structured drape</li>
                        <li>High-density tonal embroidered SIDZIL monogram</li>
                        <li>Pre-shrunk fabric ensures no shrinkage after wash</li>
                      </ul>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Fabric, Weight & Care */}
              <div>
                <button
                  onClick={() => toggleAccordion("fabric")}
                  className="w-full py-4 flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#121214] text-left hover:text-[#C85A32] transition"
                >
                  <span>Fabric, Weight & Care</span>
                  {openAccordion === "fabric" ? (
                    <ChevronUp className="w-4 h-4 text-[#8E8B82]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8E8B82]" />
                  )}
                </button>
                <AnimatePresence>
                  {openAccordion === "fabric" && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden pb-4 text-xs font-mono text-[#686660] leading-relaxed space-y-2"
                    >
                      <p>
                        <strong className="text-[#121214]">Material:</strong>{" "}
                        {product.material || "100% Combed Heavy Cotton (400 GSM)"}
                      </p>
                      <p>
                        <strong className="text-[#121214]">Care:</strong>{" "}
                        {product.careInstructions ||
                          "Machine wash cold inside-out with neutral detergent. Do not tumble dry. Iron on reverse."}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Delivery & Returns */}
              <div>
                <button
                  onClick={() => toggleAccordion("delivery")}
                  className="w-full py-4 flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#121214] text-left hover:text-[#C85A32] transition"
                >
                  <span>Delivery & Returns Policy</span>
                  {openAccordion === "delivery" ? (
                    <ChevronUp className="w-4 h-4 text-[#8E8B82]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8E8B82]" />
                  )}
                </button>
                <AnimatePresence>
                  {openAccordion === "delivery" && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden pb-4 text-xs font-mono text-[#686660] leading-relaxed space-y-2"
                    >
                      <p>
                        <strong className="text-[#121214]">Express Shipping:</strong> Dispatched in 24 hours. Delivered across India within 3–5 business days.
                      </p>
                      <p>
                        <strong className="text-[#121214]">Doorstep Returns:</strong> 7-day hassle-free reverse pickup from your door for unwashed items with tags attached.
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Verified Customer Reviews */}
              <div>
                <button
                  onClick={() => toggleAccordion("reviews")}
                  className="w-full py-4 flex items-center justify-between text-xs font-mono uppercase tracking-wider text-[#121214] text-left hover:text-[#C85A32] transition"
                >
                  <span>Verified Customer Reviews ({reviewList.length})</span>
                  {openAccordion === "reviews" ? (
                    <ChevronUp className="w-4 h-4 text-[#8E8B82]" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-[#8E8B82]" />
                  )}
                </button>
                <AnimatePresence>
                  {openAccordion === "reviews" && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: "auto", opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden pb-6 space-y-4"
                    >
                      {/* Review List */}
                      <div className="space-y-3">
                        {reviewList.length === 0 ? (
                          <p className="text-xs font-mono text-[#8E8B82] italic">
                            No reviews yet. Be the first to wear and review this piece.
                          </p>
                        ) : (
                          reviewList.map((rev: ProductReview, idx: number) => (
                            <div
                              key={idx}
                              className="p-3 bg-[#F4F3EE] border border-[#E5E2DA]"
                            >
                              <div className="flex items-center justify-between mb-1">
                                <div className="flex items-center gap-1 text-[#C85A32]">
                                  {[...Array(rev.rating)].map((_, i) => (
                                    <Star key={i} className="w-3 h-3 fill-[#C85A32]" />
                                  ))}
                                </div>
                                <span className="text-[10px] font-mono text-[#8E8B82]">
                                  {new Date(rev.createdAt || Date.now()).toLocaleDateString("en-IN")}
                                </span>
                              </div>
                              <h5 className="font-display text-xs font-bold text-[#121214]">
                                {rev.title}
                              </h5>
                              <p className="text-xs text-[#686660] mt-1">{rev.comment}</p>
                              <div className="flex items-center gap-1 text-[10px] font-mono text-[#C85A32] mt-2">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>{rev.userName || "Customer"} · Verified Purchase</span>
                              </div>
                            </div>
                          ))
                        )}
                      </div>

                      {/* Review Submission Form */}
                      <div className="pt-3 border-t border-[#E5E2DA]">
                        <h4 className="text-xs font-mono uppercase tracking-wider text-[#121214] mb-2">
                          Add Your Review
                        </h4>
                        {user ? (
                          <form onSubmit={handleReviewSubmit} className="space-y-3">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-mono text-[#686660]">Rating:</span>
                              <select
                                value={reviewRating}
                                onChange={(e) => setReviewRating(Number(e.target.value))}
                                className="bg-[#FAF9F5] border border-[#E5E2DA] text-xs font-mono px-2 py-1 text-[#121214]"
                              >
                                <option value="5">5 Stars · Excellent</option>
                                <option value="4">4 Stars · Very Good</option>
                                <option value="3">3 Stars · Average</option>
                                <option value="2">2 Stars · Fair</option>
                                <option value="1">1 Star · Poor</option>
                              </select>
                            </div>
                            <input
                              type="text"
                              required
                              value={reviewTitle}
                              onChange={(e) => setReviewTitle(e.target.value)}
                              placeholder="Review title (e.g. Exceptional heavyweight quality)"
                              className="w-full bg-[#FAF9F5] border border-[#E5E2DA] text-xs font-mono px-3 py-2 text-[#121214] focus:outline-none focus:border-[#121214]"
                            />
                            <textarea
                              required
                              rows={2}
                              value={reviewComment}
                              onChange={(e) => setReviewComment(e.target.value)}
                              placeholder="Details on drape, fabric hand-feel, and fit..."
                              className="w-full bg-[#FAF9F5] border border-[#E5E2DA] text-xs font-mono px-3 py-2 text-[#121214] focus:outline-none focus:border-[#121214]"
                            />
                            <button
                              type="submit"
                              disabled={submittingReview}
                              className="px-5 py-2 bg-[#121214] hover:bg-[#C85A32] text-[#FAF9F5] text-xs font-mono uppercase tracking-widest transition"
                            >
                              {submittingReview ? "Submitting..." : "Post Review"}
                            </button>
                          </form>
                        ) : (
                          <p className="text-xs font-mono text-[#686660]">
                            <Link href="/login" className="underline text-[#121214] font-bold">
                              Sign in
                            </Link>{" "}
                            to post a verified purchase review.
                          </p>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>
        </div>

        {/* You May Also Like Recommendation Grid */}
        {relatedProducts.length > 0 && (
          <div className="mt-20 pt-16 border-t border-[#E5E2DA]">
            <ScrollReveal animation="fade-up" duration={0.95} className="flex items-end justify-between mb-8">
              <div>
                <p className="text-[10px] font-mono tracking-[0.3em] uppercase text-[#C85A32] mb-1">
                  CURATED SELECTION
                </p>
                <h2 className="font-display text-3xl font-black uppercase text-[#121214] tracking-tight">
                  You May Also Like
                </h2>
              </div>
              <Link
                href="/shop"
                className="text-xs font-mono tracking-widest uppercase text-[#686660] hover:text-[#121214] border-b border-[#E5E2DA] pb-0.5 transition"
              >
                View Catalog →
              </Link>
            </ScrollReveal>

            <ScrollStagger staggerDelay={0.14} className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {relatedProducts.map((p) => (
                <ScrollStaggerItem key={p.id}>
                  <ProductCard
                    id={p.id}
                    name={p.name}
                    slug={p.slug}
                    price={p.price}
                    compareAtPrice={p.compareAtPrice}
                    images={p.images}
                    categoryName={p.category?.name}
                    isNew={p.isNew}
                    variants={p.variants}
                  />
                </ScrollStaggerItem>
              ))}
            </ScrollStagger>
          </div>
        )}
      </div>

      {/* Size Guide Modal */}
      <SizeGuideModal
        isOpen={sizeGuideOpen}
        onClose={() => setSizeGuideOpen(false)}
        categoryName={product.category?.name || "Apparel"}
      />

      {/* Mobile Sticky Add to Cart Bar */}
      <AnimatePresence>
        {showMobileStickyBar && (
          <motion.div
            initial={{ y: "100%", opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: "100%", opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 280 }}
            className="sm:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#FAF9F5]/95 backdrop-blur-md border-t border-[#E5E2DA] px-4 py-3 shadow-[0_-8px_20px_rgba(0,0,0,0.08)] pb-safe"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                {images[0]?.url && (
                  <Image
                    src={images[0].url}
                    alt={product.name}
                    width={40}
                    height={48}
                    unoptimized={images[0].url.startsWith("data:") || images[0].url.startsWith("blob:")}
                    className="w-10 h-12 object-cover bg-[#E8E6DF] border border-[#E5E2DA] shrink-0"
                  />
                )}
                <div className="min-w-0">
                  <h4 className="text-xs font-bold text-[#121214] truncate uppercase tracking-tight">{product.name}</h4>
                  <div className="flex items-center gap-1.5 mt-0.5">
                    <span className="text-xs font-mono font-bold text-[#121214]">
                      ₹{product.price.toLocaleString("en-IN")}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 bg-[#E8E6DF] text-[#121214]">
                      {selectedSize}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={handleAddToCart}
                  disabled={addingToCart || !matchedVariant || matchedVariant.stock <= 0}
                  className="px-4 py-2.5 bg-[#121214] hover:bg-[#C85A32] text-[#FAF9F5] text-[11px] font-mono tracking-wider uppercase font-bold disabled:opacity-50 flex items-center gap-1.5 active:scale-95 transition-all"
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>{addingToCart ? "Adding..." : "Add to Cart"}</span>
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
