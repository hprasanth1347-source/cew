import React from "react";

export default function TermsOfServicePage() {
  return (
    <div className="pt-28 pb-20 bg-[#FAF9F6] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 border-b border-[#E7D6C1] mb-8">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            LEGAL & AGREEMENT
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#35221A] uppercase mt-1">
            TERMS OF SERVICE
          </h1>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-[#4B2F23] leading-relaxed bg-[#F7F0E6] p-6 sm:p-8 rounded-2xl border border-[#E7D6C1]">
          <p>
            Welcome to SIDZIL. By accessing or using our platform, you agree to be bound by these
            Terms of Service and our associated store policies.
          </p>

          <h3 className="font-bold text-[#35221A] uppercase text-sm pt-2">1. PRODUCT PRESENTATION & ACCURACY</h3>
          <p>
            We strive to display our garments, colors, and textures as accurately as possible. Due
            to screen calibration variations and artisanal enzyme dyeing processes, slight tonal
            variations may exist between digital preview and physical piece.
          </p>

          <h3 className="font-bold text-[#35221A] uppercase text-sm pt-2">2. PRICING & INVENTORY</h3>
          <p>
            Prices are listed in Indian Rupees (INR) and are inclusive of GST. We reserve the right to
            limit order quantities on limited edition drops to prevent unauthorized bulk resale.
          </p>

          <h3 className="font-bold text-[#35221A] uppercase text-sm pt-2">3. GOVERNING LAW</h3>
          <p>
            These terms and any separate agreements shall be governed by and construed in accordance
            with the laws of Mumbai, Maharashtra, India.
          </p>
        </div>
      </div>
    </div>
  );
}
