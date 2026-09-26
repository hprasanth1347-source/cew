import React from "react";
import Link from "next/link";
import { Truck, Clock, ShieldCheck, HelpCircle } from "lucide-react";

export default function ShippingPage() {
  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 border-b border-[#E7D6C1] mb-8">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            POLICY & FULFILLMENT
          </span>
          <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#35221A] uppercase mt-1">
            SHIPPING POLICY
          </h1>
        </div>

        <div className="space-y-8 text-xs sm:text-sm text-[#4B2F23] leading-relaxed">
          <section className="bg-[#F7F0E6] p-6 rounded-2xl border border-[#E7D6C1]">
            <h2 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-3 flex items-center gap-2">
              <Truck className="w-5 h-5 text-[#6B4633]" />
              PAN-INDIA DELIVERY COVERAGE
            </h2>
            <p className="mb-2">
              SIDZIL ships to over 19,000 PIN codes across India. All shipments are dispatched from
              our central fulfillment atelier in Mumbai, Maharashtra via air express couriers (Bluedart,
              Delhivery, DTDC).
            </p>
            <p>
              Orders over <strong>₹1,499</strong> automatically receive <strong>FREE EXPRESS SHIPPING</strong>.
              For orders below ₹1,499, a flat shipping fee of ₹99 is applied.
            </p>
          </section>

          <section className="bg-[#F7F0E6] p-6 rounded-2xl border border-[#E7D6C1]">
            <h2 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-3 flex items-center gap-2">
              <Clock className="w-5 h-5 text-[#6B4633]" />
              ESTIMATED TIMELINES
            </h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Dispatch:</strong> All verified orders are packaged and handed over to courier within 24 business hours.</li>
              <li><strong>Metro Cities (Mumbai, Delhi NCR, Bengaluru, Hyderabad, Chennai, Kolkata):</strong> 2–4 business days.</li>
              <li><strong>Rest of India:</strong> 3–6 business days.</li>
              <li><strong>North-East & Remote Regions:</strong> 5–7 business days.</li>
            </ul>
          </section>

          <section className="bg-[#F7F0E6] p-6 rounded-2xl border border-[#E7D6C1]">
            <h2 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A] mb-3 flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#6B4633]" />
              ORDER TRACKING & NOTIFICATIONS
            </h2>
            <p>
              Once your package leaves our studio, you will receive an SMS and Email notification
              containing your tracking URL and AWB number. You can also monitor real-time timeline
              progression directly inside your{" "}
              <Link href="/account/orders" className="text-[#35221A] font-bold underline">
                My Orders
              </Link>{" "}
              dashboard.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
