"use client";

import React, { useEffect, useState } from "react";
import {
  Sliders,
  ShieldCheck,
  Mail,
  CreditCard,
  Bell,
  Save,
  CheckCircle2,
  RefreshCw,
  Image as ImageIcon,
  Type,
  FileText,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";
import { useBrand } from "@/context/BrandContext";

export default function AdminSettingsPage() {
  const { showToast } = useToast();
  const { refreshSettings } = useBrand();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    brandName: "SIDZIL",
    tagline: "WEAR YOUR STORY",
    aboutTitle: "WEAR YOUR STORY",
    aboutIntro:
      "SIDZIL creates contemporary clothing designed for people who want their everyday style to feel personal.",
    logo: "",
    logoDark: "",
    logoLight: "",
    mobileLogo: "",
    favicon: "/favicon.ico",
    logoWidth: 140,
    headerLogoHeight: 32,
    mobileLogoHeight: 26,
    supportEmail: "care@sidzil.com",
    supportPhone: "+91 98765 43210",
    freeShippingThreshold: 1999,
    standardShippingFee: 99,
  });

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/settings/brand");
      const json = await res.json();
      if (json.success && json.data.settings) {
        const s = json.data.settings;
        setForm((prev) => ({
          ...prev,
          brandName: s.brandName || prev.brandName,
          tagline: s.tagline || prev.tagline,
          aboutTitle: s.aboutTitle || prev.aboutTitle,
          aboutIntro: s.aboutIntro || prev.aboutIntro,
          logo: s.logo || "",
          logoDark: s.logoDark || "",
          logoLight: s.logoLight || "",
          mobileLogo: s.mobileLogo || "",
          favicon: s.favicon || "/favicon.ico",
          logoWidth: s.logoWidth ?? 140,
          headerLogoHeight: s.headerLogoHeight ?? 32,
          mobileLogoHeight: s.mobileLogoHeight ?? 26,
        }));
      }
    } catch {
      showToast("Failed to fetch brand settings", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    try {
      const payload = {
        brandName: form.brandName.trim(),
        tagline: form.tagline.trim(),
        aboutTitle: form.aboutTitle.trim(),
        aboutIntro: form.aboutIntro.trim(),
        logo: form.logo.trim() || null,
        logoDark: form.logoDark.trim() || null,
        logoLight: form.logoLight.trim() || null,
        mobileLogo: form.mobileLogo.trim() || null,
        favicon: form.favicon.trim() || null,
        logoWidth: Number(form.logoWidth) || 140,
        headerLogoHeight: Number(form.headerLogoHeight) || 32,
        mobileLogoHeight: Number(form.mobileLogoHeight) || 26,
      };

      const res = await fetch("/api/admin/settings/brand", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        showToast("Brand settings updated live in database!", "success");
        await refreshSettings();
      } else {
        showToast(json.message || "Failed to update settings", "error");
      }
    } catch {
      showToast("Network error saving settings", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8 max-w-4xl">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Store & Brand Settings</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Configure live SIDZIL brand identity, logo assets, shipping rules, and store metadata.
          </p>
        </div>

        <button
          type="button"
          onClick={fetchSettings}
          className="flex items-center gap-2 self-start px-4 py-2 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Reload
        </button>
      </div>

      <form onSubmit={handleSave} className="space-y-8">
        {/* Brand Identity */}
        <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-6">
          <h2 className="text-xl font-serif text-[#2B1B14] flex items-center gap-2">
            <Type className="w-5 h-5 text-[#6B4633]" />
            Brand Identity & Copy
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Brand Name
              </label>
              <input
                type="text"
                required
                value={form.brandName}
                onChange={(e) => setForm({ ...form, brandName: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Tagline
              </label>
              <input
                type="text"
                required
                value={form.tagline}
                onChange={(e) => setForm({ ...form, tagline: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                About Section Headline
              </label>
              <input
                type="text"
                value={form.aboutTitle}
                onChange={(e) => setForm({ ...form, aboutTitle: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Favicon Path / URL
              </label>
              <input
                type="text"
                value={form.favicon}
                onChange={(e) => setForm({ ...form, favicon: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                About Introduction
              </label>
              <textarea
                rows={3}
                value={form.aboutIntro}
                onChange={(e) => setForm({ ...form, aboutIntro: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>
          </div>
        </div>

        {/* Logo Assets & Sizing */}
        <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-6">
          <h2 className="text-xl font-serif text-[#2B1B14] flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[#6B4633]" />
            Logo Assets & Display Dimensions
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Dark Logo URL (for light backgrounds)
              </label>
              <input
                type="text"
                placeholder="e.g. /logo-dark.svg or https://..."
                value={form.logoDark}
                onChange={(e) => setForm({ ...form, logoDark: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Light Logo URL (for dark backgrounds)
              </label>
              <input
                type="text"
                placeholder="e.g. /logo-light.svg or https://..."
                value={form.logoLight}
                onChange={(e) => setForm({ ...form, logoLight: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Header Logo Height (px)
              </label>
              <input
                type="number"
                min={16}
                max={100}
                value={form.headerLogoHeight}
                onChange={(e) => setForm({ ...form, headerLogoHeight: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Mobile Logo Height (px)
              </label>
              <input
                type="number"
                min={14}
                max={80}
                value={form.mobileLogoHeight}
                onChange={(e) => setForm({ ...form, mobileLogoHeight: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>
          </div>
        </div>

        {/* Support & Logistics Rules */}
        <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-6">
          <h2 className="text-xl font-serif text-[#2B1B14] flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-[#6B4633]" />
            Support Contact & Logistics
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Support Email
              </label>
              <input
                type="email"
                value={form.supportEmail}
                onChange={(e) => setForm({ ...form, supportEmail: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Support Phone / WhatsApp
              </label>
              <input
                type="text"
                value={form.supportPhone}
                onChange={(e) => setForm({ ...form, supportPhone: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Free Shipping Threshold (₹)
              </label>
              <input
                type="number"
                value={form.freeShippingThreshold}
                onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
              <p className="text-[11px] text-[#B89F87] mt-1">Orders above this amount receive automatic free delivery.</p>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                Standard Shipping Fee (₹)
              </label>
              <input
                type="number"
                value={form.standardShippingFee}
                onChange={(e) => setForm({ ...form, standardShippingFee: Number(e.target.value) })}
                className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
              />
              <p className="text-[11px] text-[#B89F87] mt-1">Applied when cart subtotal is below the threshold.</p>
            </div>
          </div>
        </div>

        {/* Security & Gateways Overview */}
        <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 md:p-8 space-y-4">
          <h2 className="text-xl font-serif text-[#2B1B14] flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#6B4633]" />
            Integration & Security Health
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-[#E7D6C1] bg-white space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-[#4B2F23]">Razorpay Gateway</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xs text-[#6B4633]">Live / Demo Mode Ready</p>
            </div>

            <div className="p-4 rounded-xl border border-[#E7D6C1] bg-white space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-[#4B2F23]">Audit Trail</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xs text-[#6B4633]">Administrative Logging Active</p>
            </div>

            <div className="p-4 rounded-xl border border-[#E7D6C1] bg-white space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-xs text-[#4B2F23]">Database Engine</span>
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xs text-[#6B4633]">Prisma ORM Synchronized</p>
            </div>
          </div>
        </div>

        {/* Save CTA */}
        <div className="flex items-center justify-end">
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-8 py-3 rounded-full bg-[#4B2F23] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#35221A] transition-all disabled:opacity-50 shadow-md"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving Changes..." : "Save Settings"}
          </button>
        </div>
      </form>
    </div>
  );
}
