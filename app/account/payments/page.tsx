"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CreditCard,
  ShieldCheck,
  Lock,
  ArrowRight,
  CheckCircle2,
  Clock,
  RefreshCw,
} from "lucide-react";
import { ListSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";

interface PaymentRecord {
  paymentId?: string | null;
  gateway: string;
  status: string;
  amount?: number;
  createdAt?: string;
  orderId: string;
  orderNumber: string;
  orderStatus: string;
  orderTotal: number;
  orderCreatedAt: string;
}

export default function CustomerPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me/orders?limit=20");
      if (!res.ok) throw new Error("Failed to load payment history");
      const json = await res.json();
      if (json.success) {
        // Collect all verified payments across orders
        const paymentList: PaymentRecord[] = [];
        const orders = json.data.orders as Array<{
          id: string;
          orderNumber: string;
          status: string;
          total: number;
          createdAt: string;
          payments?: Array<{
            paymentId?: string | null;
            gateway: string;
            status: string;
            amount?: number;
            createdAt?: string;
          }>;
        }>;
        orders.forEach((o) => {
          if (o.payments && o.payments.length > 0) {
            o.payments.forEach((p) => {
              paymentList.push({
                ...p,
                orderId: o.id,
                orderNumber: o.orderNumber,
                orderStatus: o.status,
                orderTotal: o.total,
                orderCreatedAt: o.createdAt,
              });
            });
          }
        });
        setPayments(paymentList);
      } else {
        throw new Error(json.message || "Failed to load payments");
      }
    } catch (err: unknown) {
      console.error("Payments load error:", err);
      setError("Unable to load transaction records. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
  }, []);

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6">
        <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
          FINANCIAL PRIVACY & SECURITY
        </span>
        <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
          PAYMENT METHODS & TRANSACTIONS
        </h2>
        <p className="text-xs text-[#8C7B70] mt-1 font-sans">
          Review secure tokenized payment methods and cryptographic settlement records.
        </p>
      </div>

      {/* Security Assurance Banner */}
      <div className="p-6 rounded-2xl bg-gradient-to-br from-[#FAF5EE] to-[#F1E5D5] border border-[#D3C4AC] shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#35221A] text-[#FAF9F6] flex items-center justify-center shrink-0 shadow-sm">
            <Lock className="w-5 h-5 text-[#D4AF37]" />
          </div>
          <div>
            <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              ZERO-CARD-STORAGE ARCHITECTURE
            </h3>
            <p className="text-xs text-[#6B4633] font-sans mt-1 max-w-xl leading-relaxed">
              For your safety, SIDZIL does not store CVV codes, card numbers, or UPI PINs. All payment instruments are tokenized by Razorpay in compliance with RBI regulations and PCI-DSS Level 1 specifications.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0 bg-white/80 backdrop-blur px-3 py-1.5 rounded-full border border-[#D3C4AC] text-[11px] font-mono font-bold text-[#1E562A]">
          <ShieldCheck className="w-4 h-4 text-[#1E562A]" />
          <span>PCI-DSS Verified</span>
        </div>
      </div>

      {/* Saved Instruments Overview */}
      <div className="p-6 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] shadow-xs space-y-4">
        <div className="flex items-center gap-2">
          <CreditCard className="w-4 h-4 text-[#6B4633]" />
          <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
            PAYMENT METHODS
          </h3>
        </div>

        <div className="p-5 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white border border-[#D3C4AC] flex items-center justify-center text-[#35221A] font-bold font-mono text-xs">
              RZP
            </div>
            <div>
              <h4 className="text-xs font-bold text-[#35221A] font-mono uppercase">
                Razorpay Checkout Gateway
              </h4>
              <p className="text-[11px] text-[#8C7B70] font-sans">
                Supports UPI (GPay, PhonePe, Paytm), NetBanking, Debit/Credit Cards & EMI.
              </p>
            </div>
          </div>

          <span className="text-[10px] font-mono text-[#1E562A] font-bold uppercase px-2.5 py-1 rounded-full bg-[#EAF3EA] border border-[#BDDEC0] self-start sm:self-auto">
            Active on Checkout
          </span>
        </div>
      </div>

      {/* Verified Transaction Settlement History */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
            TRANSACTION RECEIPTS ({payments.length})
          </h3>

          <button
            onClick={fetchPayments}
            className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold text-[#6B4633] hover:text-[#35221A] transition"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
        </div>

        {loading ? (
          <ListSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={fetchPayments} />
        ) : payments.length === 0 ? (
          <div className="py-12 text-center bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 text-xs text-[#8C7B70]">
            No verified transactions recorded yet. Transactions are automatically logged upon completing an order.
          </div>
        ) : (
          <div className="space-y-3">
            {payments.map((p, idx) => {
              const formattedDate = new Date(p.createdAt || p.orderCreatedAt).toLocaleDateString(
                "en-IN",
                {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                }
              );

              const isSuccess = p.status === "SUCCESS" || p.status === "PAID";
              const isRefunded = p.status === "REFUNDED";

              return (
                <div
                  key={p.paymentId || idx}
                  className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 flex-1 min-w-0">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        isSuccess
                          ? "bg-[#EAF3EA] text-[#1E562A] border-[#BDDEC0]"
                          : isRefunded
                          ? "bg-[#F3EBF9] text-[#5B2188] border-[#DFCAF1]"
                          : "bg-[#FAF1D6] text-[#7A5B0B] border-[#E8D497]"
                      }`}
                    >
                      {isSuccess ? (
                        <CheckCircle2 className="w-5 h-5" />
                      ) : (
                        <Clock className="w-5 h-5" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <Link
                          href={`/account/orders/${p.orderId}`}
                          className="text-xs sm:text-sm font-bold font-mono text-[#35221A] hover:text-[#6B4633] transition"
                        >
                          Order #{p.orderNumber}
                        </Link>
                        <span
                          className={`text-[9px] font-mono font-bold tracking-wider uppercase px-2 py-0.5 rounded-full ${
                            isSuccess
                              ? "bg-[#EAF3EA] text-[#1E562A]"
                              : isRefunded
                              ? "bg-[#F3EBF9] text-[#5B2188]"
                              : "bg-[#FAF1D6] text-[#7A5B0B]"
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>

                      <p className="text-[11px] font-mono text-[#8C7B70]">
                        Ref: {p.paymentId || "Online Settlement"} · Provider: {p.gateway}
                      </p>
                      <p className="text-[10px] text-[#8C7B70] mt-0.5 font-sans">
                        Settled on {formattedDate}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4 border-t sm:border-t-0 pt-3 sm:pt-0 border-[#F1E5D5]">
                    <div className="text-right">
                      <div className="text-base font-black text-[#35221A] font-mono">
                        ₹{(p.amount || p.orderTotal).toLocaleString("en-IN")}
                      </div>
                      <div className="text-[10px] font-mono text-[#1E562A]">
                        INR Settled
                      </div>
                    </div>

                    <Link
                      href={`/account/orders/${p.orderId}`}
                      className="p-2 rounded-lg bg-[#FAF9F6] border border-[#E7D6C1] text-[#4B2F23] hover:text-[#35221A] hover:border-[#6B4633] transition"
                      title="View Order Receipt"
                    >
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
