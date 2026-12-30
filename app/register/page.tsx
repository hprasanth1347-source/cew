"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, Mail, User, Phone, ArrowLeft, ArrowRight, Eye, EyeOff } from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register, loginWithGoogle } = useAuth();
  const { success, error } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    const res = await loginWithGoogle();
    setLoading(false);

    if (res.success) {
      if (!res.user) {
        return;
      }
      success("Welcome to CEW!");
      router.push("/account");
    } else {
      error(res.message || "Google sign-in failed");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 6) {
      error("Password must be at least 6 characters.");
      return;
    }

    setLoading(true);
    const res = await register(name, email, password, phone);
    setLoading(false);

    if (res.success) {
      success("Account created successfully! Welcome to CEW.");
      router.push("/account");
    } else {
      error(res.message || "Registration failed");
    }
  };

  return (
    <div className="min-h-[100svh] bg-[#FAF9F6] grid grid-cols-1 lg:grid-cols-2">
      {/* Left Panel: Matching Photographic Canvas with White Logo & Tagline */}
      <aside className="relative hidden lg:block overflow-hidden bg-[#1D140F]">
        <Image
          src="/hero-luxury.jpg"
          alt="CEW Campaign"
          fill
          priority
          sizes="50vw"
          className="object-cover object-[72%_center] outline outline-1 -outline-offset-1 outline-black/10"
          draggable={false}
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent pointer-events-none"
          aria-hidden="true"
        />
        <div className="absolute bottom-10 left-10 z-10">
          <Logo variant="light" showTagline={true} size="lg" href="/" />
        </div>
      </aside>

      {/* Right Panel: Matching Warm-Cream Create Account Surface */}
      <section className="flex flex-col justify-between min-h-[100svh] px-6 sm:px-12 lg:px-16 py-6 sm:py-10 bg-[#FAF9F6]">
        {/* Top Utility Row */}
        <div className="flex items-center justify-between">
          <div className="lg:hidden">
            <Logo variant="dark" showTagline={false} size="sm" href="/" />
          </div>
          <a
            href="/"
            className="relative z-20 ml-auto inline-flex items-center gap-2 min-h-[44px] px-3 -mr-3 text-xs font-mono uppercase tracking-widest text-[#6B4633] hover:text-[#2B1B14] transition-colors duration-150 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Return to Store</span>
          </a>
        </div>

        {/* Form Container */}
        <div className="w-full max-w-[420px] mx-auto my-auto py-8">
          <div className="mb-8">
            <p className="text-[10px] font-mono uppercase tracking-[0.28em] text-[#8C7B70] mb-2">
              NEW MEMBERSHIP
            </p>
            <h1 className="text-3xl sm:text-[34px] font-bold font-serif text-[#2B1B14] tracking-tight leading-tight [text-wrap:balance]">
              Create Your Account
            </h1>
            <p className="text-xs sm:text-sm text-[#6B4633] mt-2 leading-relaxed [text-wrap:pretty]">
              Join CEW for seamless checkout, order tracking, wishlist, and early access.
            </p>
          </div>

          {/* Google Sign-in Button */}
          <div className="mb-6">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full py-3.5 px-4 bg-white hover:bg-stone-50 text-[#2B1B14] text-xs font-bold tracking-[0.18em] uppercase rounded-full border border-[#D3C4AC] transition flex items-center justify-center gap-3 shadow-sm hover:shadow active:scale-[0.99] disabled:opacity-50 cursor-pointer"
            >
              <svg width="18" height="18" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Continue with Google</span>
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#E7D6C1]" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-[#FAF9F6] px-4 text-[10px] font-mono tracking-[0.22em] text-[#8C7B70]">
                  or register with email
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[11px] font-mono font-semibold tracking-[0.16em] uppercase text-[#4B2F23] mb-1.5">
                Full Name
              </label>
              <div className="relative flex items-center">
                <User className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Arjun Verma"
                  className="w-full bg-white border border-[#D3C4AC] rounded-xl pl-10 pr-4 py-3 text-sm text-[#2B1B14] placeholder:text-[#A39386] focus:outline-none focus:border-[#6B4633] focus:ring-1 focus:ring-[#6B4633] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono font-semibold tracking-[0.16em] uppercase text-[#4B2F23] mb-1.5">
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
                  className="w-full bg-white border border-[#D3C4AC] rounded-xl pl-10 pr-4 py-3 text-sm text-[#2B1B14] placeholder:text-[#A39386] focus:outline-none focus:border-[#6B4633] focus:ring-1 focus:ring-[#6B4633] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono font-semibold tracking-[0.16em] uppercase text-[#4B2F23] mb-1.5">
                Phone Number <span className="text-[#8C7B70] font-normal">(Optional)</span>
              </label>
              <div className="relative flex items-center">
                <Phone className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full bg-white border border-[#D3C4AC] rounded-xl pl-10 pr-4 py-3 text-sm text-[#2B1B14] placeholder:text-[#A39386] focus:outline-none focus:border-[#6B4633] focus:ring-1 focus:ring-[#6B4633] transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-mono font-semibold tracking-[0.16em] uppercase text-[#4B2F23] mb-1.5">
                Create Password
              </label>
              <div className="relative flex items-center">
                <Lock className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full bg-white border border-[#D3C4AC] rounded-xl pl-10 pr-11 py-3 text-sm text-[#2B1B14] placeholder:text-[#A39386] focus:outline-none focus:border-[#6B4633] focus:ring-1 focus:ring-[#6B4633] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3.5 text-[#8C7B70] hover:text-[#2B1B14] transition-colors"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-[#2B1B14] hover:bg-[#3E271D] text-[#FAF9F6] text-xs font-bold tracking-[0.22em] uppercase rounded-full transition shadow-md disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              <span>{loading ? "CREATING ACCOUNT..." : "CREATE ACCOUNT"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <p className="mt-7 text-center text-xs text-[#6B4633]">
            Already have an account?{" "}
            <Link href="/login" className="font-bold text-[#2B1B14] underline underline-offset-4">
              Sign in
            </Link>
          </p>
        </div>

        <div className="h-4" aria-hidden="true" />
      </section>
    </div>
  );
}
