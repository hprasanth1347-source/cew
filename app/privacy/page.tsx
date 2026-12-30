import React from "react";

export default function PrivacyPolicyPage() {
  return (
    <div className="pt-28 pb-20 bg-[#FAF9F6] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 border-b border-[#E7D6C1] mb-8">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            LEGAL & COMPLIANCE
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#35221A] uppercase mt-1">
            PRIVACY POLICY
          </h1>
        </div>

        <div className="space-y-6 text-xs sm:text-sm text-[#4B2F23] leading-relaxed bg-[#F7F0E6] p-6 sm:p-8 rounded-2xl border border-[#E7D6C1]">
          <p>
            At SIDZIL (&quot;we&quot;, &quot;our&quot;, &quot;us&quot;), we take your privacy seriously. This Privacy Policy
            describes how your personal data is collected, used, and shared when you visit or make a
            purchase from sidzil.com.
          </p>

          <h3 className="font-bold text-[#35221A] uppercase text-sm pt-2">1. INFORMATION WE COLLECT</h3>
          <p>
            When you make a purchase, we collect details necessary to process your transaction: your
            name, billing address, shipping address, email address, and phone number. We do NOT store
            card numbers, CVV, or UPI PINs. All payment processing is securely executed via PCI-DSS
            compliant gateways like Razorpay.
          </p>

          <h3 className="font-bold text-[#35221A] uppercase text-sm pt-2">2. HOW WE USE YOUR INFORMATION</h3>
          <p>
            We use your order information to fulfill orders, arrange shipping, provide invoices,
            communicate order updates, and prevent potential fraud.
          </p>

          <h3 className="font-bold text-[#35221A] uppercase text-sm pt-2">3. DATA SECURITY</h3>
          <p>
            We implement 256-bit SSL encryption, HttpOnly session tokens, and strict role-based access
            controls. Your personal information is never sold to third-party brokers.
          </p>
        </div>
      </div>
    </div>
  );
}
