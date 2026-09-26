"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Check } from "lucide-react";
import { useToast } from "@/context/ToastContext";

export default function NewProductPage() {
  const router = useRouter();
  const { success, error } = useToast();

  const [categories, setCategories] = useState<any[]>([]);
  const [collections, setCollections] = useState<any[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    sku: "",
    description: "",
    shortDescription: "",
    price: "",
    compareAtPrice: "",
    categoryId: "",
    collectionId: "",
    imageUrl: "",
    material: "100% Combed Cotton / Heavy French Terry",
    careInstructions: "Machine wash cold inside out with like colors.",
    color: "Deep Brown",
    stockPerSize: "15",
  });

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => d.success && setCategories(d.data.categories || []));

    fetch("/api/collections")
      .then((r) => r.json())
      .then((d) => d.success && setCollections(d.data.collections || []));
  }, []);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const generatedSlug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const generatedSku = `SDZ-${val.slice(0, 3).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: generatedSlug,
      sku: prev.sku || generatedSku,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.slug || !formData.price || !formData.sku) {
      error("Please fill in required product fields.");
      return;
    }

    setSubmitting(true);

    const sizes = ["XS", "S", "M", "L", "XL", "XXL"];
    const variants = sizes.map((s) => ({
      size: s,
      color: formData.color,
      sku: `${formData.sku}-${s}`,
      price: Number(formData.price),
      stock: Number(formData.stockPerSize) || 10,
    }));

    try {
      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          price: Number(formData.price),
          compareAtPrice: formData.compareAtPrice ? Number(formData.compareAtPrice) : undefined,
          categoryId: formData.categoryId || undefined,
          collectionId: formData.collectionId || undefined,
          variants,
        }),
      });

      const json = await res.json();
      if (res.ok) {
        success(`Product ${formData.name} created with 6 size variants!`);
        router.push("/admin/products");
      } else {
        error(json.message || "Failed to create product");
      }
    } catch {
      error("Network error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B4633] hover:text-[#35221A]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      <div className="bg-[#FFF9F1] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8 shadow-sm">
        <h1 className="text-xl sm:text-2xl font-bold font-serif uppercase tracking-wider text-[#35221A] mb-6">
          CREATE NEW CATALOGUE PIECE
        </h1>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Product Title *
              </label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={handleNameChange}
                placeholder="e.g. Heavyweight Boxy Hoodie"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Base SKU *
              </label>
              <input
                type="text"
                required
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                placeholder="SDZ-HD-003"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                URL Slug *
              </label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Primary Image URL
              </label>
              <input
                type="url"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://images.unsplash.com/..."
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Selling Price (INR) *
              </label>
              <input
                type="number"
                required
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="1999"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Compare Price / Strikethrough (INR)
              </label>
              <input
                type="number"
                value={formData.compareAtPrice}
                onChange={(e) => setFormData({ ...formData, compareAtPrice: e.target.value })}
                placeholder="2499"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Category
              </label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A]"
              >
                <option value="">Select Category</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Collection Capsule
              </label>
              <select
                value={formData.collectionId}
                onChange={(e) => setFormData({ ...formData, collectionId: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A]"
              >
                <option value="">Select Collection</option>
                {collections.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
              Full Product Description *
            </label>
            <textarea
              required
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe silhouette, drape, ribbing details..."
              className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
            />
          </div>

          {/* Variants Pre-generation options */}
          <div className="p-4 rounded-xl bg-[#F7F0E6] border border-[#E7D6C1]">
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#35221A] mb-3">
              AUTOMATIC VARIANT SETUP (XS, S, M, L, XL, XXL)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs text-[#6B4633] mb-1">Color Name:</label>
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder="e.g. Deep Brown"
                  className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded text-xs px-3 py-2 text-[#35221A]"
                />
              </div>
              <div>
                <label className="block text-xs text-[#6B4633] mb-1">Initial Stock Per Size:</label>
                <input
                  type="number"
                  value={formData.stockPerSize}
                  onChange={(e) => setFormData({ ...formData, stockPerSize: e.target.value })}
                  className="w-full bg-[#FFF9F1] border border-[#B89F87] rounded text-xs px-3 py-2 text-[#35221A]"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md disabled:opacity-50"
          >
            {submitting ? "PUBLISHING PIECE..." : "PUBLISH PIECE TO CATALOGUE"}
          </button>
        </form>
      </div>
    </div>
  );
}
