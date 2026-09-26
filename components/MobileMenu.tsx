"use client";

import React from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { X, Heart, User, ShoppingBag, ShieldCheck, ArrowRight } from "lucide-react";
import Logo from "./Logo";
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

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "Collections", href: "/collections" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-50 bg-[#35221A]/95 backdrop-blur-xl flex flex-col justify-between p-6 sm:p-8 text-[#FFF9F1]"
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between border-b border-[#4B2F23] pb-6">
            <Logo variant="light" />
            <button
              onClick={onClose}
              className="p-2 text-[#E7D6C1] hover:text-white transition"
              aria-label="Close menu"
            >
              <X className="w-7 h-7" />
            </button>
          </div>

          {/* Staggered Navigation Items */}
          <div className="flex flex-col gap-4 py-8">
            {navLinks.map((link, idx) => (
              <motion.div
                key={link.label}
                initial={{ opacity: 0, y: 25 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 + idx * 0.07, duration: 0.4 }}
              >
                <Link
                  href={link.href}
                  onClick={onClose}
                  className="group flex items-center justify-between text-2xl sm:text-3xl font-serif text-[#FFF9F1] hover:text-[#E7D6C1] transition py-1"
                >
                  <span>{link.label}</span>
                  <ArrowRight className="w-5 h-5 opacity-0 -translate-x-3 group-hover:opacity-100 group-hover:translate-x-0 transition text-[#E7D6C1]" />
                </Link>
              </motion.div>
            ))}

            <motion.div
              initial={{ opacity: 0, y: 25 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.4 }}
              className="pt-4 border-t border-[#4B2F23] flex flex-col gap-3"
            >
              <button
                onClick={() => {
                  onClose();
                  onOpenSearch();
                }}
                className="flex items-center gap-3 text-lg text-[#E7D6C1] hover:text-white py-1"
              >
                <span>Search Products</span>
              </button>

              <Link
                href="/wishlist"
                onClick={onClose}
                className="flex items-center justify-between text-lg text-[#E7D6C1] hover:text-white py-1"
              >
                <span className="flex items-center gap-3">
                  <Heart className="w-5 h-5" /> Wishlist
                </span>
                {wishlistCount > 0 && (
                  <span className="bg-[#6B4633] text-[#FFF9F1] text-xs px-2 py-0.5 rounded-full font-sans">
                    {wishlistCount}
                  </span>
                )}
              </Link>

              <button
                onClick={() => {
                  onClose();
                  openCart();
                }}
                className="flex items-center justify-between text-lg text-[#E7D6C1] hover:text-white py-1 text-left"
              >
                <span className="flex items-center gap-3">
                  <ShoppingBag className="w-5 h-5" /> Cart
                </span>
                {cartCount > 0 && (
                  <span className="bg-[#6B4633] text-[#FFF9F1] text-xs px-2 py-0.5 rounded-full font-sans">
                    {cartCount}
                  </span>
                )}
              </button>

              <Link
                href={user ? "/account" : "/login"}
                onClick={onClose}
                className="flex items-center gap-3 text-lg text-[#E7D6C1] hover:text-white py-1"
              >
                <User className="w-5 h-5" /> {user ? "My Account" : "Sign In / Register"}
              </Link>

              {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
                <Link
                  href="/admin"
                  onClick={onClose}
                  className="flex items-center gap-3 text-base text-[#D4AF37] font-semibold py-1"
                >
                  <ShieldCheck className="w-5 h-5" /> Admin Dashboard
                </Link>
              )}
            </motion.div>
          </div>

          {/* Bottom Info */}
          <div className="border-t border-[#4B2F23] pt-6 flex flex-col gap-2 text-xs text-[#B89F87]">
            <p className="tracking-widest uppercase font-mono">SIDZIL — WEAR YOUR STORY</p>
            <p>Style • Comfort • Confidence</p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
