"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, X } from "lucide-react";
import { SidzilIcon } from "./Logo";
import MobileMenu from "./MobileMenu";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { useBrand } from "@/context/BrandContext";

export default function Header() {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  // Track transparency as state so child colors re-render correctly
  const [transparent, setTransparent] = useState(true);

  const { itemCount: cartCount, openCart } = useCart();
  const { itemCount: wishlistCount } = useWishlist();
  const { user } = useAuth();
  const { settings } = useBrand();

  const brandName = settings?.brandName || "SIDZIL";
  const tagline = settings?.tagline || "WEAR YOUR STORY";

  const isHomePage = pathname === "/";

  // ── Scroll-based transparent header (homepage only) ──────────────────────
  useEffect(() => {
    const applyState = () => {
      const isTop = window.scrollY < 80;
      const shouldBeTransparent = isHomePage && isTop;
      setTransparent(shouldBeTransparent);

      // Also directly manipulate nav bg for zero-lag response
      const nav = navRef.current;
      if (!nav) return;
      if (shouldBeTransparent) {
        nav.style.backgroundColor = "transparent";
        nav.style.borderBottomColor = "transparent";
        nav.style.backdropFilter = "none";
      } else {
        nav.style.backgroundColor = "rgba(255,249,241,0.97)";
        nav.style.borderBottomColor = "#D3C4AC";
        nav.style.backdropFilter = "blur(8px)";
      }
    };

    // Run immediately on mount/pathname change (no delay)
    applyState();

    window.addEventListener("scroll", applyState, { passive: true });
    return () => window.removeEventListener("scroll", applyState);
  }, [isHomePage]);

  // When search opens, make header solid
  useEffect(() => {
    if (searchOpen) {
      setTransparent(false);
    } else {
      setTransparent(isHomePage && window.scrollY < 80);
    }
  }, [searchOpen, isHomePage]);

  const navLinks = [
    { label: "Home", href: "/" },
    { label: "Shop", href: "/shop" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      window.location.href = `/shop?search=${encodeURIComponent(searchQuery.trim())}`;
    }
  };

  if (pathname.startsWith("/admin")) return null;

  // ── Colour tokens based on transparency ──────────────────────────────────
  const logoColor    = transparent ? "#ffffff" : "#35221A";
  const taglineClr   = transparent ? "rgba(255,255,255,0.6)" : "#6B4633";
  const navTextClr   = transparent ? "#ffffff" : "#35221A";
  const navHoverClr  = transparent ? "rgba(255,255,255,0.75)" : "#6B4633";
  const iconColor    = transparent ? "#ffffff" : "#35221A";
  const activeLine   = transparent ? "#ffffff" : "#6B4633";
  const borderStyle  = transparent
    ? "border-b border-transparent"
    : "border-b border-[#D3C4AC]";

  return (
    <>
      <nav
        ref={navRef}
        id="site-nav"
        className={`fixed top-0 left-0 right-0 z-50 transition-[background-color,border-color,backdrop-filter] duration-300 ${borderStyle}`}
        style={{
          /* initial state is transparent — JS will update it reactively */
          backgroundColor: isHomePage ? "transparent" : "rgba(255,249,241,0.97)",
          borderBottomColor: isHomePage ? "transparent" : "#D3C4AC",
          backdropFilter: isHomePage ? "none" : "blur(8px)",
        }}
      >
        {/* ── Desktop ─────────────────────────────────────────────── */}
        <div className="hidden md:flex max-w-7xl mx-auto px-6 h-18 py-4 items-center justify-between">

          {/* Logo */}
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 group select-none hover:opacity-90 transition-opacity"
            aria-label={`${brandName} Home`}
          >
            <SidzilIcon
              className="w-8 h-8 transition-all duration-300 group-hover:scale-105"
              style={{ color: logoColor }}
            />
            <span className="inline-flex flex-col items-start leading-none">
              <span
                className="font-display text-2xl font-extrabold tracking-tight transition-colors duration-300"
                style={{ color: logoColor }}
              >
                {brandName}
              </span>
              <span
                className="text-[8px] font-mono tracking-[0.35em] uppercase mt-1 transition-colors duration-300"
                style={{ color: taglineClr }}
              >
                {tagline}
              </span>
            </span>
          </Link>

          {/* Nav Links */}
          <div className="flex items-center gap-8">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className="relative text-[13px] tracking-widest uppercase font-mono font-bold transition-colors duration-200"
                  style={{ color: isActive ? (transparent ? "#ffffff" : "#6B4633") : navTextClr }}
                  onMouseEnter={e => (e.currentTarget.style.color = navHoverClr)}
                  onMouseLeave={e => (e.currentTarget.style.color = isActive ? (transparent ? "#ffffff" : "#6B4633") : navTextClr)}
                >
                  {link.label}
                  {isActive && (
                    <span
                      className="absolute -bottom-1 left-0 right-0 h-px transition-colors duration-300"
                      style={{ backgroundColor: activeLine }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-5">
            {/* Search */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Search products"
              className="p-1 transition-colors duration-200"
              style={{ color: iconColor }}
            >
              <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
              </svg>
            </button>

            {/* Wishlist */}
            <Link href="/wishlist" aria-label="Wishlist" className="relative p-1 transition-colors duration-200" style={{ color: iconColor }}>
              <Heart className="w-[19px] h-[19px] stroke-[1.5]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#6B4633] text-[#FFF9F1] text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <button onClick={openCart} aria-label="Open cart" className="relative p-1 transition-colors duration-200" style={{ color: iconColor }}>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#6B4633] text-[#FFF9F1] text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold">
                  {cartCount}
                </span>
              )}
            </button>

            {/* Account */}
            <Link href={user ? "/account" : "/login"} aria-label="Account" className="inline-flex items-center justify-center p-1 transition-colors duration-200" style={{ color: iconColor }}>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
            </Link>
          </div>
        </div>

        {/* ── Mobile ──────────────────────────────────────────────── */}
        <div className="flex md:hidden items-center justify-between px-4 h-14 relative">
          {/* Left */}
          <div className="flex items-center gap-4">
            <button onClick={() => setMobileMenuOpen(true)} className="p-1 transition-colors" aria-label="Menu" style={{ color: iconColor }}>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>
            <button onClick={() => setSearchOpen(!searchOpen)} aria-label="Search" className="p-1 transition-colors" style={{ color: iconColor }}>
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
              </svg>
            </button>
          </div>

          {/* Center Logo */}
          <Link href="/" className="absolute left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5" aria-label={`${brandName} Home`}>
            <SidzilIcon className="w-5 h-5 transition-colors duration-300" style={{ color: logoColor }} />
            <span className="inline-flex flex-col items-center leading-none">
              <span className="font-display text-lg font-extrabold tracking-tight transition-colors duration-300" style={{ color: logoColor }}>{brandName}</span>
              <span className="text-[7px] font-mono tracking-[0.3em] uppercase mt-0.5 transition-colors duration-300" style={{ color: taglineClr }}>{tagline}</span>
            </span>
          </Link>

          {/* Right */}
          <div className="flex items-center gap-4">
            <Link href={user ? "/account" : "/login"} aria-label="Account" className="p-1 transition-colors" style={{ color: iconColor }}>
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
            </Link>
            <button onClick={openCart} aria-label="Open cart" className="relative p-1 transition-colors" style={{ color: iconColor }}>
              <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 0 0-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 0 0-16.536-1.84M7.5 14.25 5.106 5.272M6 20.25a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Zm12.75 0a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0Z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#6B4633] text-[#FFF9F1] text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── Search Dropdown ─────────────────────────────────────── */}
        {searchOpen && (
          <div className="border-t border-[#D3C4AC] bg-[#F7F0E6] py-3.5 px-6 animate-in fade-in slide-in-from-top-2 duration-200">
            <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex items-center gap-3">
              <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className="text-[#6B4633] shrink-0">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
              </svg>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search shirts, t-shirts, hoodies, cargo pants..."
                className="w-full bg-transparent text-[#35221A] placeholder-[#8A7A68] text-xs sm:text-sm font-mono focus:outline-none"
                autoFocus
              />
              <button type="submit" className="text-[11px] uppercase tracking-wider font-mono font-bold text-[#FFF9F1] bg-[#4B2F23] hover:bg-[#35221A] px-3.5 py-1.5 transition-colors shrink-0">
                Search
              </button>
              <button type="button" onClick={() => setSearchOpen(false)} className="p-1 text-[#8A7A68] hover:text-[#35221A] shrink-0" aria-label="Close search">
                <X className="w-4 h-4" />
              </button>
            </form>
          </div>
        )}
      </nav>

      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onOpenSearch={() => { setMobileMenuOpen(false); setSearchOpen(true); }}
      />
    </>
  );
}
