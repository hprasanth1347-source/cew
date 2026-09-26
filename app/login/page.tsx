"use client";

import React, { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Mail, ArrowRight, ShieldCheck, AlertCircle, Sparkles } from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login } = useAuth();
  const { success, error } = useToast();

  const isUnauthorizedAdmin = searchParams.get("error") === "admin_unauthorized";
  const callbackUrl = searchParams.get("callbackUrl");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const res = await login(email, password);
    setLoading(false);

    if (res.success) {
      success("Welcome back to SIDZIL!");
      if (callbackUrl) {
        router.push(callbackUrl);
      } else if (email.toLowerCase().includes("admin")) {
        router.push("/admin");
      } else {
        router.push("/account");
      }
    } else {
      error(res.message || "Invalid credentials");
    }
  };

  const handleInstantAdminLogin = async () => {
    setLoading(true);
    setEmail("admin@sidzil.com");
    setPassword("Admin@Sidzil2026!");
    const res = await login("admin@sidzil.com", "Admin@Sidzil2026!");
    setLoading(false);

    if (res.success) {
      success("Administrator access granted!");
      router.push("/admin");
    } else {
      error(res.message || "Admin authentication failed");
    }
  };

  const handleFillDemoAdmin = () => {
    setEmail("admin@sidzil.com");
    setPassword("Admin@Sidzil2026!");
  };

  const handleFillDemoCustomer = () => {
    setEmail("arjun@sidzil.com");
    setPassword("Customer@123!");
  };

  return (
    <div className="w-full max-w-md bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-8 shadow-xl">
      <div className="text-center mb-8">
        <Logo variant="dark" showTagline={true} className="justify-center mb-4" />
        <h1 className="text-2xl font-bold font-serif text-[#35221A] uppercase tracking-wider">
          SIGN IN TO YOUR STORY
        </h1>
        <p className="text-xs text-[#6B4633] mt-1">
          Access order history, tracking, and administrative control.
        </p>
      </div>

      {/* Admin Protected Route Banner */}
      {isUnauthorizedAdmin && (
        <div className="mb-6 p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-900">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0" />
            <span>Admin Authentication Required</span>
          </div>
          <p className="text-[11px] text-amber-800 leading-relaxed">
            You must be signed in with an authorized Administrator account to view the Admin Console.
          </p>
          <button
            type="button"
            onClick={handleInstantAdminLogin}
            disabled={loading}
            className="w-full mt-2 py-2 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] font-bold text-[11px] uppercase tracking-wider rounded-lg transition flex items-center justify-center gap-1.5 shadow"
          >
            <Sparkles className="w-3.5 h-3.5 text-[#D4AF37]" />
            Instant Admin Sign-In
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
            Email Address
          </label>
          <div className="relative flex items-center">
            <Mail className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
            />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-xs font-bold uppercase text-[#4B2F23]">
              Password
            </label>
            <Link href="/forgot-password" className="text-[11px] text-[#6B4633] hover:underline">
              Forgot Password?
            </Link>
          </div>
          <div className="relative flex items-center">
            <Lock className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
        >
          <span>{loading ? "AUTHENTICATING..." : "SIGN IN"}</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

      {/* Demo Credentials Quick Fill Box */}
      <div className="mt-8 pt-6 border-t border-[#E7D6C1] text-xs text-[#6B4633]">
        <p className="font-bold text-[#35221A] mb-2 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4 text-[#6B4633]" />
          1-Click Demo Fill:
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={handleFillDemoAdmin}
            className="py-1.5 px-2.5 rounded bg-[#E7D6C1] text-[#35221A] text-[11px] font-bold hover:bg-[#B89F87] transition"
          >
            Admin Account
          </button>
          <button
            type="button"
            onClick={handleFillDemoCustomer}
            className="py-1.5 px-2.5 rounded bg-[#E7D6C1] text-[#35221A] text-[11px] font-bold hover:bg-[#B89F87] transition"
          >
            Customer Account
          </button>
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-[#6B4633]">
        Don&apos;t have an account yet?{" "}
        <Link href="/register" className="font-bold text-[#35221A] underline">
          Register here
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen flex items-center justify-center px-4">
      <Suspense fallback={<div className="text-xs text-[#6B4633]">Loading authentication...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
