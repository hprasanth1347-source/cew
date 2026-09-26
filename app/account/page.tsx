"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { User, Package, Heart, LogOut, ShieldCheck, MapPin } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function AccountPage() {
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login");
    }
  }, [user, loading, router]);

  useEffect(() => {
    if (user) {
      fetch("/api/auth/me")
        .then((res) => res.json())
        .then((data) => {
          if (data.success) setProfile(data.data.user);
        });
    }
  }, [user]);

  if (loading || !user) {
    return (
      <div className="pt-32 pb-20 text-center text-sm text-[#6B4633]">
        Loading your SIDZIL profile...
      </div>
    );
  }

  return (
    <div className="pt-28 pb-20 bg-[#FFF9F1] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-6 border-b border-[#E7D6C1] mb-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
              MEMBER PROFILE
            </span>
            <h1 className="text-2xl sm:text-4xl font-bold font-serif text-[#35221A] uppercase mt-1">
              WELCOME BACK, {user.name || "STORYTELLER"}
            </h1>
          </div>

          <div className="flex items-center gap-3">
            {(user.role === "ADMIN" || user.role === "SUPER_ADMIN") && (
              <Link
                href="/admin"
                className="px-4 py-2 bg-[#D4AF37] text-[#35221A] text-xs font-bold uppercase tracking-wider rounded-lg flex items-center gap-1.5 shadow"
              >
                <ShieldCheck className="w-4 h-4" /> Admin Panel
              </Link>
            )}
            <button
              onClick={() => logout()}
              className="px-4 py-2 border border-[#B89F87] text-[#4B2F23] hover:bg-[#E7D6C1] text-xs font-bold uppercase tracking-wider rounded-lg flex items-center gap-1.5 transition"
            >
              <LogOut className="w-4 h-4" /> Sign Out
            </button>
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {/* Orders Box */}
          <Link
            href="/account/orders"
            className="p-6 rounded-2xl bg-[#F7F0E6] border border-[#E7D6C1] hover:border-[#6B4633] transition shadow-sm group block"
          >
            <Package className="w-8 h-8 text-[#6B4633] mb-3 group-hover:scale-110 transition" />
            <h3 className="text-base font-bold font-serif text-[#35221A] uppercase tracking-wider mb-1">
              MY ORDERS & TRACKING
            </h3>
            <p className="text-xs text-[#6B4633]">
              View order history, status updates, and live delivery timeline.
            </p>
          </Link>

          {/* Wishlist Box */}
          <Link
            href="/wishlist"
            className="p-6 rounded-2xl bg-[#F7F0E6] border border-[#E7D6C1] hover:border-[#6B4633] transition shadow-sm group block"
          >
            <Heart className="w-8 h-8 text-[#6B4633] mb-3 group-hover:scale-110 transition" />
            <h3 className="text-base font-bold font-serif text-[#35221A] uppercase tracking-wider mb-1">
              SAVED WISHLIST
            </h3>
            <p className="text-xs text-[#6B4633]">
              Manage pieces you have bookmarked for upcoming releases.
            </p>
          </Link>

          {/* Profile Details Box */}
          <div className="p-6 rounded-2xl bg-[#F7F0E6] border border-[#E7D6C1] shadow-sm flex flex-col justify-between">
            <div>
              <User className="w-8 h-8 text-[#6B4633] mb-3" />
              <h3 className="text-base font-bold font-serif text-[#35221A] uppercase tracking-wider mb-1">
                ACCOUNT DETAILS
              </h3>
              <p className="text-xs text-[#4B2F23]"><strong>Email:</strong> {user.email}</p>
              <p className="text-xs text-[#4B2F23]"><strong>Phone:</strong> {user.phone || "Not provided"}</p>
              <p className="text-xs text-[#4B2F23]"><strong>Role:</strong> {user.role}</p>
            </div>
          </div>
        </div>

        {/* Addresses */}
        <div className="bg-[#FFF9F1] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-4">
            <MapPin className="w-5 h-5 text-[#6B4633]" />
            <h3 className="text-base font-bold font-serif uppercase tracking-wider text-[#35221A]">
              SAVED DELIVERY ADDRESSES
            </h3>
          </div>

          {profile?.addresses && profile.addresses.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {profile.addresses.map((addr: any) => (
                <div key={addr.id} className="p-4 rounded-xl bg-[#F7F0E6] border border-[#E7D6C1] text-xs text-[#4B2F23]">
                  <p className="font-bold text-[#35221A] mb-1">{addr.fullName} ({addr.phone})</p>
                  <p>{addr.addressLine1}</p>
                  {addr.addressLine2 && <p>{addr.addressLine2}</p>}
                  <p>{addr.city}, {addr.state} - {addr.postalCode}</p>
                  <p>{addr.country}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-[#8C7B70]">
              No saved addresses yet. Addresses are automatically saved upon your first checkout.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
