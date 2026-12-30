"use client";

import React, { useEffect, useState, useRef } from "react";
import {
  Upload,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Calendar,
  Mail,
  Phone,
  Shield,
  Save,
} from "lucide-react";
import UserAvatar from "@/components/dashboard/UserAvatar";
import { useToast } from "@/context/ToastContext";
import { useDashboard } from "@/components/dashboard/DashboardLayout";
import { OverviewSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";

interface CustomerProfileData {
  id: string;
  name: string | null;
  email: string;
  phone: string | null;
  avatar: string | null;
  image?: string | null;
  role?: string;
  status?: string;
  emailVerified?: string | Date | null;
  phoneVerified?: string | Date | null;
  createdAt?: string | Date;
}

export default function CustomerProfilePage() {
  const { success, error: toastError } = useToast();
  const { refreshDashboard } = useDashboard();

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [profile, setProfile] = useState<CustomerProfileData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Form states
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const fetchProfile = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me");
      if (!res.ok) throw new Error("Failed to load profile");
      const json = await res.json();
      if (json.success) {
        setProfile(json.data.user);
        setName(json.data.user.name || "");
        setPhone(json.data.user.phone || "");
      } else {
        throw new Error(json.message || "Failed to load profile");
      }
    } catch (err: unknown) {
      console.error("Profile load error:", err);
      setError("Unable to load profile data. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch("/api/me/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, phone }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Profile updated successfully");
        setProfile(data.data.user);
        refreshDashboard();
      } else {
        toastError(data.message || "Failed to update profile");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleAvatarFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      toastError("Please select a valid image file (JPEG, PNG, WebP).");
      return;
    }

    if (file.size > 10 * 1024 * 1024) {
      toastError("Image file size must not exceed 10 MB.");
      return;
    }

    setIsUploadingAvatar(true);
    const formData = new FormData();
    formData.append("file", file);

    try {
      const res = await fetch("/api/me/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Profile picture updated");
        setProfile(data.data.user);
        refreshDashboard();
      } else {
        toastError(data.message || "Failed to upload avatar");
      }
    } catch {
      toastError("Network error while uploading image.");
    } finally {
      setIsUploadingAvatar(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleAvatarDelete = async () => {
    setIsUploadingAvatar(true);
    try {
      const res = await fetch("/api/me/avatar", {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Profile picture removed");
        setProfile(data.data.user);
        refreshDashboard();
      } else {
        toastError(data.message || "Failed to remove avatar");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  if (loading) {
    return <OverviewSkeleton />;
  }

  if (error || !profile) {
    return <ErrorState message={error || undefined} onRetry={fetchProfile} />;
  }

  const joinDate = profile.createdAt
    ? new Date(profile.createdAt).toLocaleDateString("en-IN", {
        month: "long",
        day: "numeric",
        year: "numeric",
      })
    : "Member";

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6">
        <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
          MEMBER IDENTITY
        </span>
        <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
          PERSONAL PROFILE
        </h2>
        <p className="text-xs text-[#8C7B70] mt-1 font-sans">
          Manage your personal details, verified communications, and cloud atelier avatar.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Personal Information Form (7 cols) */}
        <div className="lg:col-span-7 space-y-6">
          {/* Avatar Management Card */}
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              PROFILE PICTURE
            </h3>

            <div className="flex flex-col sm:flex-row items-center gap-6 pt-2">
              <div className="relative">
                <UserAvatar
                  src={profile.avatar || profile.image}
                  name={profile.name}
                  size="xl"
                />
                {isUploadingAvatar && (
                  <div className="absolute inset-0 bg-black/40 rounded-full flex items-center justify-center text-white text-[10px] font-mono">
                    Uploading...
                  </div>
                )}
              </div>

              <div className="space-y-2 text-center sm:text-left">
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarFileSelect}
                    className="hidden"
                    id="avatar-upload"
                  />
                  <label
                    htmlFor="avatar-upload"
                    className="cursor-pointer inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-wider uppercase transition shadow-xs active:scale-95"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload New Photo</span>
                  </label>

                  {(profile.avatar || profile.image) && (
                    <button
                      type="button"
                      onClick={handleAvatarDelete}
                      disabled={isUploadingAvatar}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full border border-[#D3C4AC] hover:border-[#991B1B] text-[#6B4633] hover:text-[#991B1B] text-xs font-mono font-semibold uppercase tracking-wider transition active:scale-95"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <p className="text-[11px] text-[#8C7B70] font-sans">
                  JPEG, PNG, or WebP up to 10 MB. Optimized via cloud storage CDN.
                </p>
              </div>
            </div>
          </div>

          {/* Edit Details Form */}
          <form
            onSubmit={handleProfileUpdate}
            className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-4"
          >
            <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              PERSONAL INFORMATION
            </h3>

            <div className="space-y-4 pt-1">
              <div>
                <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your Name"
                  className="w-full text-xs font-sans bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl px-3.5 py-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white transition"
                />
              </div>

              <div>
                <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                  Account Email (Primary Login)
                </label>
                <div className="relative">
                  <input
                    type="email"
                    disabled
                    value={profile.email}
                    className="w-full text-xs font-mono bg-[#F7F0E6] border border-[#E7D6C1] rounded-xl px-3.5 py-2.5 text-[#8C7B70] cursor-not-allowed"
                  />
                  <span className="absolute right-3 top-2.5 text-[10px] font-mono text-[#8C7B70] uppercase">
                    Non-editable
                  </span>
                </div>
                <p className="text-[10px] text-[#8C7B70] mt-1 font-sans">
                  To modify your account email, please contact customer concierge.
                </p>
              </div>

              <div>
                <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
                  Contact Phone Number
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98765 43210"
                  className="w-full text-xs font-mono bg-[#FAF9F6] border border-[#D3C4AC] rounded-xl px-3.5 py-2.5 text-[#35221A] focus:outline-none focus:border-[#6B4633] focus:bg-white transition"
                />
                <p className="text-[10px] text-[#8C7B70] mt-1 font-sans">
                  Used for SMS order tracking and courier delivery coordination.
                </p>
              </div>
            </div>

            <div className="pt-3 border-t border-[#F1E5D5] flex justify-end">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-wider uppercase transition shadow-sm active:scale-95 disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSaving ? "Saving..." : "Save Changes"}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Column: Account Status & Metadata (5 cols) */}
        <div className="lg:col-span-5 space-y-6">
          <div className="p-6 rounded-2xl bg-white border border-[#E7D6C1] shadow-xs space-y-4">
            <h3 className="text-xs sm:text-sm font-bold font-serif uppercase tracking-wider text-[#35221A]">
              ACCOUNT OVERVIEW
            </h3>

            <div className="divide-y divide-[#F1E5D5] text-xs font-sans">
              <div className="py-3 flex items-center justify-between">
                <span className="text-[#8C7B70] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#6B4633]" />
                  <span>Member Since</span>
                </span>
                <span className="font-mono font-bold text-[#35221A]">{joinDate}</span>
              </div>

              <div className="py-3 flex items-center justify-between">
                <span className="text-[#8C7B70] flex items-center gap-2">
                  <Mail className="w-4 h-4 text-[#6B4633]" />
                  <span>Email Verification</span>
                </span>
                {profile.emailVerified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#1E562A] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#7A5B0B] font-bold">
                    <AlertCircle className="w-3.5 h-3.5" />
                    Pending
                  </span>
                )}
              </div>

              <div className="py-3 flex items-center justify-between">
                <span className="text-[#8C7B70] flex items-center gap-2">
                  <Phone className="w-4 h-4 text-[#6B4633]" />
                  <span>Phone Verification</span>
                </span>
                {profile.phone ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-mono text-[#1E562A] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Provided
                  </span>
                ) : (
                  <span className="text-[11px] font-mono text-[#8C7B70]">Not added</span>
                )}
              </div>

              <div className="py-3 flex items-center justify-between">
                <span className="text-[#8C7B70] flex items-center gap-2">
                  <Shield className="w-4 h-4 text-[#6B4633]" />
                  <span>Account Tier</span>
                </span>
                <span className="font-mono font-bold text-[#35221A] uppercase tracking-wider">
                  {profile.role === "SUPER_ADMIN" || profile.role === "ADMIN" ? "Atelier Executive" : "Standard Member"}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
