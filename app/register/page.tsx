"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, Mail, User, Phone, ArrowRight } from "lucide-react";
import Logo from "@/components/Logo";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";

export default function RegisterPage() {
  const router = useRouter();
  const { register } = useAuth();
  const { success, error } = useToast();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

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
      success("Account created successfully! Welcome to SIDZIL.");
      router.push("/account");
    } else {
      error(res.message || "Registration failed");
    }
  };

  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen flex items-center justify-center px-4">
      <div className="w-full max-w-md bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1] p-8 shadow-xl">
        <div className="text-center mb-8">
          <Logo variant="dark" showTagline={true} className="justify-center mb-4" />
          <h1 className="text-2xl font-bold font-serif text-[#35221A] uppercase tracking-wider">
            CREATE YOUR ACCOUNT
          </h1>
          <p className="text-xs text-[#6B4633] mt-1">
            Join the community and enjoy seamless checkout & order tracking.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
              Full Name *
            </label>
            <div className="relative flex items-center">
              <User className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Arjun Verma"
                className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
              Email Address *
            </label>
            <div className="relative flex items-center">
              <Mail className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="arjun@example.com"
                className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
              Phone Number (Optional)
            </label>
            <div className="relative flex items-center">
              <Phone className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
              Create Password *
            </label>
            <div className="relative flex items-center">
              <Lock className="w-4 h-4 text-[#8C7B70] absolute left-3.5" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded-lg pl-10 pr-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:ring-1 focus:ring-[#6B4633]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
          >
            <span>{loading ? "CREATING ACCOUNT..." : "REGISTER"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#6B4633]">
          Already have an account?{" "}
          <Link href="/login" className="font-bold text-[#35221A] underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
