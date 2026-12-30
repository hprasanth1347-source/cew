"use client";

import React, { useState } from "react";
import { Mail, Phone, Send, MessageCircle } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useBrand } from "@/context/BrandContext";
import { ScrollReveal } from "@/components/ScrollReveal";

export default function ContactPage() {
  const { success, error } = useToast();
  const { settings } = useBrand();
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);

  const brandName = settings?.brandName || "SIDZIL";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const json = await res.json();
      if (res.ok) {
        success("Message sent! Our concierge team will respond within 24 hours.");
        setFormData({ name: "", email: "", phone: "", message: "" });
      } else {
        error(json.message || "Failed to send message.");
      }
    } catch {
      error("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pt-24 pb-20 bg-[#FAF9F6] min-h-screen">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <ScrollReveal animation="fade-up" duration={0.95} className="py-8 sm:py-12 border-b border-[#D3C4AC] mb-12">
          <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-2">
            Get in Touch
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#35221A]">
            Contact {brandName}
          </h1>
          <p className="text-sm text-[#6B5D50] mt-2 max-w-xl font-sans">
            Whether you have questions regarding sizing, custom capsule drops, or order status, our team is at your disposal.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          {/* Left Column: Direct Atelier Contacts */}
          <ScrollReveal animation="fade-right" duration={0.95} distance={28} className="space-y-6">
            <div className="border border-[#D3C4AC] bg-[#EFE6D6] p-8">
              <p className="text-[10px] tracking-[0.3em] text-[#6B4633] uppercase font-mono mb-3">
                Studio &amp; Fulfilment
              </p>
              <h2 className="font-display text-2xl font-bold text-[#35221A] mb-4">
                {brandName} Design Atelier
              </h2>
              <p className="text-xs text-[#6B5D50] leading-relaxed mb-6 font-mono">
                Design, cutting &amp; statewide dispatch.<br />
                Mon – Sat: 10:00 AM – 7:00 PM IST
              </p>

              <div className="space-y-3 border-t border-[#D3C4AC] pt-4">
                <div className="flex items-center gap-3 text-xs text-[#6B5D50]">
                  <Mail className="w-4 h-4 text-[#6B4633]" />
                  <a href="mailto:care@sidzil.com" className="hover:text-[#35221A] font-mono">
                    care@sidzil.com
                  </a>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#6B5D50]">
                  <Phone className="w-4 h-4 text-[#6B4633]" />
                  <a href="tel:+919876543210" className="hover:text-[#35221A] font-mono">
                    +91 98765 43210
                  </a>
                </div>
              </div>
            </div>

            {/* WhatsApp VIP Assistance */}
            <div className="border border-[#D3C4AC] bg-[#FAF9F6] p-6 flex items-center justify-between gap-4">
              <div>
                <p className="text-[10px] font-mono tracking-widest text-[#6B4633] uppercase mb-1">
                  Instant Support
                </p>
                <p className="text-sm font-bold text-[#35221A]">
                  Chat on WhatsApp
                </p>
              </div>
              <a
                href="https://wa.me/919876543210?text=Hello%20SIDZIL!%20I%20have%20an%20inquiry."
                target="_blank"
                rel="noreferrer"
                className="px-5 py-2.5 bg-[#25D366] text-white text-xs font-mono uppercase tracking-wider hover:bg-[#1DA851] transition-colors flex items-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Message Us</span>
              </a>
            </div>
          </ScrollReveal>

          {/* Right Column: Clean Form */}
          <ScrollReveal animation="fade-left" duration={0.95} distance={28} className="border border-[#D3C4AC] bg-[#FAF9F6] p-8 sm:p-10">
            <h3 className="font-display text-2xl font-bold text-[#35221A] mb-6">
              Send a Note
            </h3>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-[#6B4633] mb-1.5">
                  Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Your full name"
                  className="w-full bg-[#F7F0E6] border border-[#D3C4AC] px-3.5 py-2.5 text-xs text-[#35221A] font-sans placeholder-[#8A7A68] focus:outline-none focus:border-[#6B4633]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-[#6B4633] mb-1.5">
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  placeholder="name@domain.com"
                  className="w-full bg-[#F7F0E6] border border-[#D3C4AC] px-3.5 py-2.5 text-xs text-[#35221A] font-sans placeholder-[#8A7A68] focus:outline-none focus:border-[#6B4633]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-[#6B4633] mb-1.5">
                  Phone (Optional)
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  placeholder="+91 98765 43210"
                  className="w-full bg-[#F7F0E6] border border-[#D3C4AC] px-3.5 py-2.5 text-xs text-[#35221A] font-sans placeholder-[#8A7A68] focus:outline-none focus:border-[#6B4633]"
                />
              </div>

              <div>
                <label className="block text-[10px] font-mono tracking-widest uppercase text-[#6B4633] mb-1.5">
                  Message *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Tell us what you need..."
                  className="w-full bg-[#F7F0E6] border border-[#D3C4AC] px-3.5 py-2.5 text-xs text-[#35221A] font-sans placeholder-[#8A7A68] focus:outline-none focus:border-[#6B4633]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-mono tracking-widest uppercase transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? "Transmitting..." : "Send Message"}</span>
              </button>
            </form>
          </ScrollReveal>
        </div>
      </div>
    </div>
  );
}
