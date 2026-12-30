"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "motion/react";
import { X, Search, Heart, ShoppingBag, User, ArrowUpRight, ShieldCheck } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { useWishlist } from "@/context/WishlistContext";
import { useCart } from "@/context/CartContext";

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenSearch: () => void;
}

export default function MobileMenu({ isOpen, onClose, onOpenSearch }: MobileMenuProps) {
  const { user } = useAuth();
  const { itemCount: wishlistCount } = useWishlist();
  const { itemCount: cartCount, openCart } = useCart();

  // Close on ESC and on resize to desktop (>= 768px)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    const handleResize = () => {
      if (window.innerWidth >= 768 && isOpen) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("resize", handleResize);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("resize", handleResize);
    };
  }, [isOpen, onClose]);

  // Lock body scroll when open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Shop All", href: "/shop" },
    { label: "Collections", href: "/collections" },
    { label: "Best Sellers", href: "/shop?sort=bestsellers" },
    { label: "Our Story", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const categories = [
    { name: "T-Shirts", href: "/shop?category=t-shirts" },
    { name: "Shirts", href: "/shop?category=shirts" },
    { name: "Hoodies", href: "/shop?category=hoodies" },
    { name: "Cargos", href: "/shop?category=cargo-pants" },
    { name: "Jeans", href: "/shop?category=jeans" },
    { name: "Outerwear", href: "/shop?category=outerwear" },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end md:hidden">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          {/* Full-Height Drawer with Simple Premium Aesthetics */}
          <motion.aside
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", damping: 32, stiffness: 350 }}
            className="relative w-full max-w-[360px] bg-[#0E0D0C] text-[#FAF9F6] flex flex-col h-full z-10 border-l border-white/10 shadow-2xl"
          >
            {/* Top Bar: Clean Brand Mark & Close Button */}
            <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-white/10 shrink-0">
              <Link href="/" onClick={onClose} className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-[#FAF9F6] font-outfit">
                  SIDZIL
                </span>
                <span className="text-[8px] font-mono tracking-[0.32em] text-[#D4AF37] uppercase -mt-0.5">
                  WEAR YOUR CONFIDENCE
                </span>
              </Link>

              <button
                onClick={onClose}
                aria-label="Close menu"
                className="w-10 h-10 rounded-full flex items-center justify-center text-white/80 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 transition active:scale-95"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Quick Search Bar */}
            <div className="px-6 pt-4 pb-2 shrink-0">
              <button
                onClick={onOpenSearch}
                className="w-full flex items-center justify-between px-4 py-2.5 rounded-full bg-white/[0.06] border border-white/10 text-white/60 hover:text-white hover:border-[#D4AF37]/50 transition text-xs font-mono"
              >
                <span className="flex items-center gap-2.5">
                  <Search className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>Search products...</span>
                </span>
                <span className="text-[10px] text-white/40 uppercase tracking-wider font-semibold">
                  Search
                </span>
              </button>
            </div>

            {/* Scrollable Navigation Body */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-6 scrollbar-none">
              {/* Primary Large Editorial Links with Playfair Display Serif */}
              <nav className="space-y-0.5">
                {navLinks.map((link, idx) => (
                  <motion.div
                    key={link.label}
                    initial={{ opacity: 0, x: 12 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.04 + idx * 0.03, duration: 0.2 }}
                  >
                    <Link
                      href={link.href}
                      onClick={onClose}
                      className="group flex items-center justify-between py-2 transition-colors"
                    >
                      <span
                        className="text-[19px] xs:text-[21px] text-white/90 group-hover:text-[#D4AF37] transition-colors tracking-tight font-medium"
                        style={{ fontFamily: "var(--font-playfair-display), Georgia, serif" }}
                      >
                        {link.label}
                      </span>
                      <ArrowUpRight className="w-3.5 h-3.5 text-white/20 group-hover:text-[#D4AF37] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                    </Link>
                  </motion.div>
                ))}
              </nav>

              {/* Minimal Categories Grid */}
              <div className="pt-4 border-t border-white/10">
                <p className="text-[10px] font-mono tracking-[0.25em] uppercase text-white/40 mb-3">
                  Categories
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {categories.map((cat) => (
                    <Link
                      key={cat.name}
                      href={cat.href}
                      onClick={onClose}
                      className="px-3.5 py-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 hover:border-white/15 text-xs text-white/80 hover:text-white transition-all text-left font-mono"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>

            {/* Bottom Utility Bar: Account, Wishlist, Bag */}
            <div className="p-5 border-t border-white/10 bg-[#0A0A09] shrink-0 space-y-3">
              <div className="grid grid-cols-3 gap-2 text-center">
                {/* Account */}
                <Link
                  href={user ? ((user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "/admin" : "/account") : "/login"}
                  onClick={onClose}
                  className="flex flex-col items-center justify-center p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 transition active:scale-95"
                >
                  <User className="w-4 h-4 text-white/70 mb-1" />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/80 truncate w-full">
                    {!user ? "Sign In" : (user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "Admin" : "Account"}
                  </span>
                </Link>

                {/* Wishlist */}
                <Link
                  href="/wishlist"
                  onClick={onClose}
                  className="relative flex flex-col items-center justify-center p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 transition active:scale-95"
                >
                  <Heart className="w-4 h-4 text-rose-400 mb-1" />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/80">
                    Wishlist
                  </span>
                  {wishlistCount > 0 && (
                    <span className="absolute top-1 right-2 text-[9px] font-mono bg-[#D4AF37] text-black font-bold px-1 rounded-full">
                      {wishlistCount}
                    </span>
                  )}
                </Link>

                {/* Cart Bag */}
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    openCart();
                  }}
                  className="relative flex flex-col items-center justify-center p-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/5 transition active:scale-95"
                >
                  <ShoppingBag className="w-4 h-4 text-[#D4AF37] mb-1" />
                  <span className="text-[10px] font-mono uppercase tracking-wider text-white/80">
                    Bag
                  </span>
                  {cartCount > 0 && (
                    <span className="absolute top-1 right-2 text-[9px] font-mono bg-[#D4AF37] text-black font-bold px-1 rounded-full">
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>

              {/* Admin shortcut if logged in as Admin */}
              {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-[#D4AF37] text-[#0E0D0C] text-[11px] font-mono font-bold uppercase tracking-wider transition hover:bg-[#bfa032]"
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Admin Console</span>
                </Link>
              )}
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
