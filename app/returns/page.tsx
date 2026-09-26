import React from "react";
import Link from "next/link";
import { RotateCcw, CheckCircle2, AlertCircle } from "lucide-react";

export default function ReturnsPage() {
  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 border-b border-[#E7D6C1] mb-8">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            SATISFACTION GUARANTEED
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#35221A] uppercase mt-1">
            RETURNS & EXCHANGES
          </h1>
        </div>

        <div className="space-y-8 text-xs sm:text-sm text-[#4B2F23] leading-relaxed">
          <section className="bg-[#F7F0E6] p-6 rounded-2xl border border-[#E7D6C1]">
            <h2 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-3 flex items-center gap-2">
              <RotateCcw className="w-5 h-5 text-[#6B4633]" />
              7-DAY HASSLE-FREE RETURN WINDOW
            </h2>
            <p className="mb-2">
              We stand behind our garments. If an item does not fit to your satisfaction or you are
              unhappy with your selection, you may request an exchange or return within <strong>7 days</strong> of delivery.
            </p>
            <p>
              Doorstep pickup is arranged at no extra cost to you.
            </p>
          </section>

          <section className="bg-[#F7F0E6] p-6 rounded-2xl border border-[#E7D6C1]">
            <h2 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-3">
              RETURN CONDITIONS
            </h2>
            <ul className="space-y-2">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6B4633] flex-shrink-0" />
                <span>Garments must be unworn, unwashed, and in their original pristine state.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6B4633] flex-shrink-0" />
                <span>All brand tags, embroidered labels, and packaging must be intact.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6B4633] flex-shrink-0" />
                <span>Free gifts or promotional items must be returned alongside the order.</span>
              </li>
            </ul>
          </section>

          <section className="bg-[#F7F0E6] p-6 rounded-2xl border border-[#E7D6C1]">
            <h2 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-3">
              REFUND PROCESS
            </h2>
            <p>
              Once your returned item arrives at our atelier and passes visual inspection (within 48 hours),
              your refund is initiated immediately to your original payment method (UPI / Card / NetBanking).
              Refunds reflect in your account within 3–5 business days.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
