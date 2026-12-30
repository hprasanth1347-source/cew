"use client";

import React, { useState } from "react";
import {
  MessageCircle,
  ChevronDown,
  ChevronUp,
  Send,
  Package,
  CreditCard,
  RotateCcw,
  Truck,
  CheckCircle2,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

const FAQS = [
  {
    q: "How does SIDZIL sizing compare to standard streetwear?",
    a: "SIDZIL silhouettes are engineered with relaxed shoulders and tailored drape. For a boxy drop-shoulder aesthetic, choose your standard true size. For a more conventional fitted look, size down one step. Detailed chest and length charts are available on each garment's product page.",
  },
  {
    q: "What is your standard Pan-India delivery timeline?",
    a: "Orders placed before 2:00 PM IST undergo same-day atelier packing. Metropolitan destinations (Mumbai, Delhi NCR, Bangalore, Hyderabad) typically arrive within 2–3 business days via priority BlueDart air freight. Other regions arrive within 3–5 business days.",
  },
  {
    q: "How do I initiate a garment return or size exchange?",
    a: "Eligible orders (delivered within the last 7 calendar days) can be initiated directly from your My Orders tab under 'Request Return'. Our courier partner coordinates home doorstep pickup, and refunds are settled within 3–5 business days after inspection.",
  },
  {
    q: "How should I wash and care for the 400 GSM French Terry?",
    a: "To preserve tactile density and stitch longevity, machine wash cold (under 30°C) inside out using mild non-bleach detergents. Always hang dry in gentle shade or tumble dry on the lowest heat setting. Cool iron on the reverse side only.",
  },
];

export default function CustomerSupportPage() {
  const { success, error: toastError } = useToast();

  const [expandedFaq, setExpandedFaq] = useState<number | null>(0);
  const [category, setCategory] = useState<
    "ORDER_ISSUE" | "PAYMENT_ISSUE" | "RETURN_REFUND" | "SHIPPING_ISSUE" | "GENERAL"
  >("ORDER_ISSUE");
  const [orderNumber, setOrderNumber] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedTicket, setSubmittedTicket] = useState<{ id: string } | null>(null);

  const handleSubmitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await fetch("/api/me/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          orderNumber,
          subject,
          message,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Inquiry sent to atelier concierge.");
        setSubmittedTicket({ id: data.data.ticketId });
        setSubject("");
        setMessage("");
        setOrderNumber("");
      } else {
        toastError(data.message || "Failed to submit inquiry.");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            CLIENT SERVICES
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            HELP & CONCIERGE
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Need guidance regarding tailoring, dispatch schedules, or sizing? Our concierge is available daily.
          </p>
        </div>

        {/* WhatsApp direct concierge button */}
        <a
          href="https://wa.me/919876543210"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#1E562A] hover:bg-[#174421] text-white text-xs font-mono font-bold uppercase tracking-wider transition shadow-sm active:scale-95 self-start sm:self-auto"
        >
          <MessageCircle className="w-4 h-4" />
          <span>Stylist WhatsApp Hotline</span>
        </a>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Contact Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              CONTACT ATELIER CONCIERGE
            </h3>

            {submittedTicket ? (
              <div className="p-6 rounded-xl bg-[#EAF3EA] border border-[#BDDEC0] text-[#1E562A] space-y-2 text-center">
                <CheckCircle2 className="w-8 h-8 mx-auto" />
                <h4 className="text-sm font-bold font-serif uppercase">
                  Inquiry Registered
                </h4>
                <p className="text-xs font-sans">
                  Ticket Reference <strong>#{submittedTicket.id.substring(0, 10)}</strong>. A confirmation has been added to your Notification Center. Our stylists respond within 4–12 hours.
                </p>
                <button
                  onClick={() => setSubmittedTicket(null)}
                  className="mt-3 inline-block text-xs font-mono font-bold uppercase underline"
                >
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmitTicket} className="space-y-4">
                {/* Category quick selectors */}
                <div>
                  <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-2">
                    Inquiry Category *
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      { id: "ORDER_ISSUE", label: "Orders", icon: Package },
                      { id: "PAYMENT_ISSUE", label: "Payments", icon: CreditCard },
                      { id: "SHIPPING_ISSUE", label: "Shipping", icon: Truck },
                      { id: "RETURN_REFUND", label: "Returns", icon: RotateCcw },
                    ].map((item) => {
                      const Icon = item.icon;
                      const isSelected = category === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() =>
                            setCategory(
                              item.id as
                                | "ORDER_ISSUE"
                                | "PAYMENT_ISSUE"
                                | "RETURN_REFUND"
                                | "SHIPPING_ISSUE"
                                | "GENERAL"
                            )
                          }
                          className={`p-2.5 rounded-xl border flex flex-col items-center gap-1.5 text-xs font-mono font-bold uppercase transition ${
                            isSelected
                              ? "bg-[#35221A] text-[#FAF9F6] border-[#35221A] shadow-xs"
                              : "bg-[#FAF9F6] border-[#E7D6C1] text-[#6B4633] hover:border-[#6B4633]"
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          <span className="text-[10px]">{item.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                    Related Order Number (Optional)
                  </label>
                  <input
                    type="text"
                    value={orderNumber}
                    onChange={(e) => setOrderNumber(e.target.value)}
                    placeholder="e.g. SID-2026-000001"
                    className="w-full text-xs font-mono bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl px-3.5 py-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                    Subject *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Brief description of your question or issue"
                    className="w-full text-xs font-sans bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl px-3.5 py-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                    Detailed Message *
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="How can our stylists or operations team assist you?"
                    className="w-full text-xs font-sans bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl p-3 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold uppercase tracking-wider transition shadow-sm active:scale-95 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? "Sending..." : "Submit Inquiry"}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>

        {/* Right Column: FAQs Accordion (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              FREQUENTLY ASKED QUESTIONS
            </h3>

            <div className="space-y-3">
              {FAQS.map((faq, idx) => {
                const isOpen = expandedFaq === idx;
                return (
                  <div
                    key={idx}
                    className="rounded-xl border border-[#E7D6C1] overflow-hidden bg-[#FAF9F6]"
                  >
                    <button
                      type="button"
                      onClick={() => setExpandedFaq(isOpen ? null : idx)}
                      className="w-full p-3.5 text-left flex items-center justify-between gap-3 text-xs font-bold text-[#35221A] hover:text-[#6B4633] transition"
                    >
                      <span>{faq.q}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-[#8C7B70] shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-[#8C7B70] shrink-0" />
                      )}
                    </button>

                    {isOpen && (
                      <div className="px-3.5 pb-3.5 text-xs text-[#6B4633] font-sans leading-relaxed border-t border-[#F1E5D5] pt-2.5">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="pt-4 border-t border-[#F1E5D5] space-y-1.5 text-xs text-[#8C7B70] font-sans">
              <p>
                <strong>Direct Email:</strong>{" "}
                <a href="mailto:support@sidzil.com" className="text-[#35221A] underline">
                  support@sidzil.com
                </a>
              </p>
              <p>
                <strong>Hours:</strong> Mon–Sat, 10:00 AM – 7:00 PM IST
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
