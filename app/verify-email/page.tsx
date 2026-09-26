import Link from "next/link";
import { CheckCircle2, ArrowRight } from "lucide-react";
import Logo from "@/components/Logo";

export default function VerifyEmailPage() {
  return (
    <div className="min-h-screen bg-[#F7F0E6] flex flex-col justify-center py-16 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <Link href="/" className="inline-block mb-6">
          <Logo size="lg" />
        </Link>
      </div>

      <div className="mt-4 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-[#FFF9F1] py-8 px-6 sm:px-10 shadow-lg rounded-3xl border border-[#E7D6C1] text-center space-y-5">
          <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto text-emerald-700">
            <CheckCircle2 className="w-10 h-10" />
          </div>

          <h2 className="text-2xl font-serif text-[#2B1B14] tracking-tight">Email Verified</h2>
          <p className="text-sm text-[#6B4633] leading-relaxed">
            Your SIDZIL account is verified and ready. You now have full access to orders, order tracking, exclusive drop previews, and priority checkout.
          </p>

          <div className="pt-4">
            <Link
              href="/shop"
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-6 rounded-full bg-[#4B2F23] hover:bg-[#35221A] text-white text-xs font-semibold uppercase tracking-wider transition-all"
            >
              Start Exploring SIDZIL
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
