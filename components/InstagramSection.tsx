import React from "react";
import Image from "next/image";
import { ScrollReveal, ScrollStagger, ScrollStaggerItem } from "./ScrollReveal";

function InstagramIcon({ className = "w-4 h-4" }: { className?: string }) {
  return (
    <svg className={`fill-current ${className}`} viewBox="0 0 24 24">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
    </svg>
  );
}

export default function InstagramSection() {
  const photos = [
    "https://images.unsplash.com/photo-1509967419530-da38b4704bc6?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1517445312882-bc9910d016b7?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1551028719-00167b16eac5?auto=format&fit=crop&w=600&q=80",
    "https://images.unsplash.com/photo-1521572267360-ee0c2909d518?auto=format&fit=crop&w=600&q=80",
  ];

  return (
    <section className="py-12 sm:py-16 bg-[#F7F0E6] border-t border-[#E7D6C1]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <ScrollReveal animation="fade-up" duration={0.95} className="flex flex-col sm:flex-row items-center justify-between mb-8">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#35221A] font-serif uppercase tracking-wider">
              AS SEEN ON YOU
            </h2>
            <p className="text-sm text-[#6B4633] mt-1 font-sans">
              Tag @sidzil.official and hashtag #WearYourStory to be featured.
            </p>
          </div>
          <a
            href="https://instagram.com"
            target="_blank"
            rel="noreferrer"
            className="mt-4 sm:mt-0 inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#4B2F23] hover:text-[#35221A] transition bg-[#E7D6C1] px-5 py-2.5 rounded-full"
          >
            <InstagramIcon className="w-4 h-4" /> FOLLOW US
          </a>
        </ScrollReveal>

        <ScrollStagger staggerDelay={0.12} className="grid grid-cols-2 md:grid-cols-5 gap-3 sm:gap-4">
          {photos.map((src, i) => (
            <ScrollStaggerItem key={i} className={i === 4 ? "hidden md:block" : ""}>
              <div className="relative aspect-square rounded-xl overflow-hidden group shadow-sm bg-[#E7D6C1]">
                <Image
                  src={src}
                  alt="SIDZIL Instagram post"
                  fill
                  sizes="(max-width: 768px) 50vw, 20vw"
                  className="object-cover transition-transform duration-500 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-[#35221A]/40 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center text-[#FAF9F6]">
                  <InstagramIcon className="w-6 h-6" />
                </div>
              </div>
            </ScrollStaggerItem>
          ))}
        </ScrollStagger>
      </div>
    </section>
  );
}
