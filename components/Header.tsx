"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import dynamic from "next/dynamic";
import { motion, AnimatePresence } from "motion/react";
import { Heart, X, ShieldCheck, User } from "lucide-react";
import { SidzilIcon } from "./Logo";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import { useAuth } from "@/context/AuthContext";
import { useBrand } from "@/context/BrandContext";

// Lazy-load mobile menu sheet only when opened
const MobileMenu = dynamic(() => import("./MobileMenu"), { ssr: false });

export default function Header() {
  const pathname = usePathname();
  const router = useRouter();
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

  const brandName = settings?.brandName || "CEW";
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
        nav.style.backgroundColor = "rgba(250,249,246,0.97)";
        nav.style.borderBottomColor = "#E7D6C1";
        nav.style.backdropFilter = "blur(10px)";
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
      setSearchOpen(false);
      router.push(`/shop?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  if (pathname.startsWith("/admin") || pathname.startsWith("/account") || pathname.startsWith("/login")) return null;

  // ── Colour tokens — swap to white when transparent over hero image ──────
  const logoColor    = transparent ? "#FFFFFF" : "#251711";
  const taglineClr   = transparent ? "rgba(255, 255, 255, 0.78)" : "#6B4633";
  const navTextClr   = transparent ? "#FFFFFF" : "#251711";
  const navHoverClr  = transparent ? "rgba(231, 214, 193, 0.9)" : "#6B4633";
  const iconColor    = transparent ? "#FFFFFF" : "#251711";
  const activeLine   = transparent ? "#E7D6C1" : "#6B4633";

  return (
    <>
      <nav
        ref={navRef}
        id="site-nav"
        className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
        style={{
          backgroundColor: transparent ? "transparent" : "rgba(250,249,246,0.97)",
          borderBottom: transparent ? "none" : "1px solid #E7D6C1",
          backdropFilter: transparent ? "none" : "blur(10px)",
        }}
      >
        {/* ── Desktop ─────────────────────────────────────────────── */}
        <div className="hidden md:flex w-full px-6 sm:px-10 lg:px-14 xl:px-16 h-20 items-center justify-between">

          {/* Logo */}
          <Link
            href="/"
            className="inline-flex items-center gap-3 group select-none hover:opacity-90 transition-opacity"
            aria-label={`${brandName} Home`}
          >
            <svg
              viewBox="0 0 48 48"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="w-10 h-10 transition-all duration-300 group-hover:scale-105"
              style={{ color: logoColor }}
              aria-hidden="true"
            >
              {/* Outer architectural frame */}
              <polygon
                points="24,3 42,13.5 42,34.5 24,45 6,34.5 6,13.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeOpacity="0.9"
              />
              {/* Inner hairline accent */}
              <polygon
                points="24,7.5 38,15.6 38,32.4 24,40.5 10,32.4 10,15.6"
                stroke="#C8A986"
                strokeWidth="0.9"
                strokeOpacity="0.7"
              />
              {/* Architectural interlocking C / E / W monogram */}
              <path
                d="M21 17.5C17.4 17.5 15 19.9 15 24C15 28.1 17.4 30.5 21 30.5"
                stroke="currentColor"
                strokeWidth="2.1"
                strokeLinecap="square"
              />
              <path
                d="M22.5 17.5H29M22.5 24H28M22.5 30.5H29M22.5 17.5V30.5"
                stroke="#C8A986"
                strokeWidth="1.6"
                strokeLinecap="square"
              />
              <path
                d="M29.5 17.5L31.4 30.5L33.5 22.5L35.6 30.5L37.5 17.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="square"
                strokeLinejoin="miter"
              />
            </svg>
            <span className="inline-flex flex-col items-start leading-none">
              <span
                className="font-display text-2xl sm:text-[26px] font-semibold uppercase transition-colors duration-300"
                style={{
                  color: logoColor,
                  fontFamily: "var(--font-cormorant-garamond), Georgia, serif",
                  letterSpacing: "0.22em",
                }}
              >
                {brandName}
              </span>
              <span
                className="text-[8px] font-mono tracking-[0.38em] uppercase mt-1 transition-colors duration-300"
                style={{ color: taglineClr }}
              >
                WEAR YOUR CONFIDENCE
              </span>
            </span>
          </Link>

          {/* Nav Links */}
          <div className="flex items-center gap-9 lg:gap-11">
            {navLinks.map((link) => {
              const isActive =
                link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.label}
                  href={link.href}
                  className="relative text-[11px] lg:text-[12px] tracking-[0.26em] uppercase font-mono font-medium transition-colors duration-200 py-1"
                  style={{ color: isActive ? activeLine : navTextClr }}
                  onMouseEnter={e => (e.currentTarget.style.color = navHoverClr)}
                  onMouseLeave={e => (e.currentTarget.style.color = isActive ? activeLine : navTextClr)}
                >
                  {link.label}
                  {isActive && (
                    <motion.span
                      layoutId="header-active-indicator"
                      transition={{ type: "spring", stiffness: 380, damping: 32 }}
                      className="absolute -bottom-0.5 left-0 right-0 h-[1.5px]"
                      style={{ backgroundColor: activeLine }}
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {/* Action Icons */}
          <div className="flex items-center gap-6">
            {/* Search */}
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Search products"
              className="p-1 transition-transform duration-200 hover:scale-110"
              style={{ color: iconColor }}
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
              </svg>
            </button>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative p-1 transition-transform duration-200 hover:scale-110"
              style={{ color: iconColor }}
            >
              <Heart className="w-5 h-5 stroke-[1.6]" />
              {wishlistCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-[#6B4633] text-[#FAF9F6] text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Account */}
            <Link
              href={user ? ((user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "/admin" : "/account") : "/login"}
              aria-label={user ? ((user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "Admin Console" : "Account") : "Sign In"}
              className="relative inline-flex items-center justify-center p-1 transition-transform duration-200 hover:scale-110"
              style={{ color: iconColor }}
              title={user ? ((user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "Admin Console" : (user.name || "My Account")) : "Sign In"}
            >
              <svg width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0 0 12 15.75a7.488 7.488 0 0 0-5.982 2.975M15 9.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0ZM21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
                <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#D4AF37] ring-1 ring-white" title="Admin User" />
              )}
            </Link>

            {/* Cart (Shopping bag icon like in reference image) */}
            <button
              onClick={openCart}
              aria-label="Open cart"
              className="relative p-1 transition-transform duration-200 hover:scale-110"
              style={{ color: iconColor }}
            >
              <svg width="21" height="21" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.669 0-1.188-.578-1.119-1.243l1.263-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
              </svg>
              {/* Badge 0 like reference */}
              <span
                className="absolute -top-1 -right-2 text-[9px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold"
                style={{
                  backgroundColor: transparent ? "rgba(255, 255, 255, 0.25)" : "#6B4633",
                  color: transparent ? "#FFFFFF" : "#FAF9F6",
                  border: transparent ? "1px solid rgba(255,255,255,0.7)" : "none",
                }}
              >
                {cartCount}
              </span>
            </button>

            {/* Admin Console Shortcut (always visible when logged in as admin) */}
            {(user?.role === "ADMIN" || user?.role === "SUPER_ADMIN") && (
              <Link
                href="/admin"
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-mono font-bold tracking-wider uppercase transition shadow-sm ${
                  transparent
                    ? "bg-[#D4AF37] text-[#1A120B] hover:bg-[#E5C158] ring-1 ring-white/30"
                    : "bg-[#D4AF37] text-[#35221A] hover:bg-[#bfa032]"
                }`}
                title="Open Admin Console"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Admin</span>
              </Link>
            )}
          </div>
        </div>

        {/* ── Mobile Header ───────────────────────────────────────── */}
        <div className="flex md:hidden items-center justify-between px-3 sm:px-4 h-14 relative z-50">
          {/* Left Zone: Hamburger Navigation + Search */}
          <div className="flex items-center gap-0.5 z-10">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 hover:bg-black/5"
              aria-label="Open navigation menu"
            >
              <div className="flex flex-col justify-center items-start gap-[4.5px] w-5 h-5">
                <span className="w-5 h-[2px] rounded-full transition-all duration-300" style={{ backgroundColor: iconColor }} />
                <span className="w-3.5 h-[2px] rounded-full transition-all duration-300 group-hover:w-5" style={{ backgroundColor: iconColor }} />
                <span className="w-5 h-[2px] rounded-full transition-all duration-300" style={{ backgroundColor: iconColor }} />
              </div>
            </button>
            <button
              onClick={() => setSearchOpen(!searchOpen)}
              aria-label="Search catalog"
              className="w-10 h-10 rounded-full flex items-center justify-center transition-all active:scale-90 hover:bg-black/5"
              style={{ color: iconColor }}
            >
              <svg width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
              </svg>
            </button>
          </div>

          {/* Center Zone: Brand Identity (Safely centered, protected from overlay collisions) */}
          <Link
            href="/"
            className="absolute left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 active:scale-95 transition-transform max-w-[140px] xs:max-w-none justify-center"
            aria-label={`${brandName} Home`}
          >
            <SidzilIcon className="w-5 h-5 shrink-0 transition-colors duration-300" style={{ color: logoColor }} />
            <span className="inline-flex flex-col items-center leading-none">
              <span className="font-display text-lg xs:text-xl font-semibold tracking-[0.2em] transition-colors duration-300 uppercase" style={{ color: logoColor }}>
                {brandName}
              </span>
              <span className="text-[6.5px] xs:text-[7px] font-mono tracking-[0.25em] uppercase mt-0.5 transition-colors duration-300 whitespace-nowrap" style={{ color: taglineClr }}>
                {tagline}
              </span>
            </span>
          </Link>

          {/* Right Zone: Account/Login + Wishlist + Cart */}
          <div className="flex items-center gap-0.5 z-10">
            {/* Account / Login */}
            <Link
              href={user ? ((user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "/admin" : "/account") : "/login"}
              aria-label={user ? ((user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "Admin Console" : "My Account") : "Sign In"}
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all active:scale-90 hover:bg-black/5"
              style={{ color: iconColor }}
              title={user ? ((user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "Admin Console" : (user.name || "My Account")) : "Sign In"}
            >
              <User className="w-[19px] h-[19px] sm:w-5 sm:h-5" strokeWidth={1.75} />
              {user && (
                <span className={`absolute bottom-1 right-1 w-2 h-2 rounded-full ring-1 ring-white ${
                  (user.role === "ADMIN" || user.role === "SUPER_ADMIN") ? "bg-[#D4AF37]" : "bg-[#D4AF37]"
                }`} />
              )}
            </Link>

            {/* Wishlist */}
            <Link
              href="/wishlist"
              aria-label="Wishlist"
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all active:scale-90 hover:bg-black/5"
              style={{ color: iconColor }}
            >
              <Heart className="w-[19px] h-[19px] sm:w-5 sm:h-5" strokeWidth={1.75} />
              {wishlistCount > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-[#6B4633] text-[#FAF9F6] text-[8.5px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold">
                  {wishlistCount}
                </span>
              )}
            </Link>

            {/* Cart */}
            <button
              onClick={openCart}
              aria-label="Open cart"
              className="relative w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-all active:scale-90 hover:bg-black/5"
              style={{ color: iconColor }}
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 1 0-7.5 0v4.5m11.356-1.993 1.263 12c.07.665-.45 1.243-1.119 1.243H4.25c-.669 0-1.188-.578-1.119-1.243l1.263-12A1.125 1.125 0 0 1 5.513 7.5h12.974c.576 0 1.059.435 1.119 1.007Z" />
              </svg>
              {cartCount > 0 && (
                <span className="absolute top-1.5 right-1.5 bg-[#6B4633] text-[#FAF9F6] text-[8.5px] w-4 h-4 rounded-full flex items-center justify-center font-mono font-bold animate-pulse">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* ── Search Dropdown ─────────────────────────────────────── */}
        <AnimatePresence>
          {searchOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="border-t border-[#D3C4AC] bg-[#F7F0E6]/98 backdrop-blur-md py-3 px-4 sm:px-6 shadow-md"
            >
              <form onSubmit={handleSearchSubmit} className="max-w-2xl mx-auto flex items-center gap-2 sm:gap-3">
                <svg width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.5" viewBox="0 0 24 24" className="text-[#6B4633] shrink-0">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-4.35-4.35M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0Z" />
                </svg>
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search tees, hoodies, cargos, jackets..."
                  className="w-full bg-transparent text-[#35221A] placeholder-[#8A7A68] text-xs sm:text-sm font-mono focus:outline-none"
                  autoFocus
                />
                <button type="submit" className="text-[10px] sm:text-[11px] uppercase tracking-wider font-mono font-bold text-[#FAF9F6] bg-[#4B2F23] hover:bg-[#35221A] px-3 sm:px-3.5 py-1.5 rounded transition-colors shrink-0">
                  Search
                </button>
                <button type="button" onClick={() => setSearchOpen(false)} className="p-1 text-[#8A7A68] hover:text-[#35221A] shrink-0" aria-label="Close search">
                  <X className="w-4 h-4" />
                </button>
              </form>

              {/* Trending Quick Search Chips */}
              <div className="max-w-2xl mx-auto mt-2 pt-2 border-t border-[#D3C4AC]/50 flex items-center gap-1.5 overflow-x-auto scrollbar-none text-[10px] font-mono text-[#8A7A68]">
                <span className="shrink-0 font-bold uppercase tracking-wider text-[#6B4633] mr-0.5">Popular:</span>
                {["Oversized Tees", "French Terry", "Cargo Pants", "Varsity Jacket"].map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => {
                      setSearchOpen(false);
                      router.push(`/shop?search=${encodeURIComponent(term)}`);
                    }}
                    className="shrink-0 px-2 py-0.5 rounded-full bg-[#EFE5D8] hover:bg-[#35221A] hover:text-[#FAF9F6] text-[#4B2F23] transition-colors border border-[#D3C4AC]/60 active:scale-95"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </nav>

      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        onOpenSearch={() => { setMobileMenuOpen(false); setSearchOpen(true); }}
      />
    </>
  );
}
