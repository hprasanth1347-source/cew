"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Check, Trash2, Sparkles, UploadCloud, Loader2 } from "lucide-react";
import { useToast } from "@/context/ToastContext";

const AVAILABLE_SIZES = ["XS", "S", "M", "L", "XL", "XXL", "Free Size"];

export default function NewProductPage() {
  const router = useRouter();
  const { success, error } = useToast();

  const [categories, setCategories] = useState<Array<{ id: string; name: string }>>([]);
  const [collections, setCollections] = useState<Array<{ id: string; name: string }>>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedSizes, setSelectedSizes] = useState<string[]>(["S", "M", "L", "XL"]);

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
    primaryImage: "",
    additionalImages: [""],
    material: "100% Combed Cotton / Heavy French Terry",
    careInstructions: "Machine wash cold inside out with like colors.",
    color: "Black",
    stockPerSize: "15",
    isNew: true,
    featured: false,
    isActive: true,
  });

  useEffect(() => {
    fetch("/api/categories")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data?.categories) {
          setCategories(d.data.categories);
        }
      })
      .catch(console.error);

    fetch("/api/collections")
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data?.collections) {
          setCollections(d.data.collections);
        }
      })
      .catch(console.error);
  }, []);

  const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    const cleanSlug = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const initials = val.replace(/[^a-zA-Z]/g, "").slice(0, 3).toUpperCase() || "ITM";
    const randomSuffix = Math.floor(100 + Math.random() * 900);

    setFormData((prev) => ({
      ...prev,
      name: val,
      slug: cleanSlug,
      sku: prev.sku || `SDZ-${initials}-${randomSuffix}`,
    }));
  };

  const toggleSize = (size: string) => {
    if (selectedSizes.includes(size)) {
      if (selectedSizes.length === 1) {
        error("At least one size variant is required.");
        return;
      }
      setSelectedSizes(selectedSizes.filter((s) => s !== size));
    } else {
      setSelectedSizes([...selectedSizes, size]);
    }
  };

  const handleAddImageUrl = () => {
    setFormData((prev) => ({
      ...prev,
      additionalImages: [...prev.additionalImages, ""],
    }));
  };

  const handleUpdateImageUrl = (index: number, val: string) => {
    const updated = [...formData.additionalImages];
    updated[index] = val;
    setFormData((prev) => ({ ...prev, additionalImages: updated }));
  };

  const handleRemoveImageUrl = (index: number) => {
    setFormData((prev) => ({
      ...prev,
      additionalImages: prev.additionalImages.filter((_, i) => i !== index),
    }));
  };

  const handleSystemFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingImage(true);
    try {
      const data = new FormData();
      for (let i = 0; i < files.length; i++) {
        data.append("files", files[i]);
      }

      const res = await fetch("/api/admin/upload", {
        method: "POST",
        body: data,
      });
      const json = await res.json();
      if (json.success && json.data?.files) {
        const uploadedUrls: string[] = (json.data.files as Array<{ url: string }>).map((f) => f.url);
        success(`Uploaded ${uploadedUrls.length} picture(s) from your system!`);

        setFormData((prev) => {
          let primary = prev.primaryImage;
          const additional = [...prev.additionalImages.filter(Boolean)];

          uploadedUrls.forEach((url) => {
            if (!primary) {
              primary = url;
            } else {
              additional.push(url);
            }
          });

          return {
            ...prev,
            primaryImage: primary,
            additionalImages: additional,
          };
        });
      } else {
        error(json.error || "Failed to upload image");
      }
    } catch {
      error("Network error uploading image from system");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      error("Product title is required.");
      return;
    }

    if (!formData.price || Number(formData.price) <= 0) {
      error("Please enter a valid selling price greater than 0.");
      return;
    }

    if (!formData.description.trim()) {
      error("Product description is required.");
      return;
    }

    setSubmitting(true);

    const baseSku = formData.sku.trim().toUpperCase() || `SDZ-PRD-${Math.floor(100 + Math.random() * 900)}`;
    const baseSlug = formData.slug.trim().toLowerCase() || formData.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");

    // Build images array
    const allImages: Array<{ url: string; alt: string }> = [];
    if (formData.primaryImage.trim()) {
      allImages.push({ url: formData.primaryImage.trim(), alt: formData.name });
    }
    formData.additionalImages.forEach((img) => {
      if (img.trim()) {
        allImages.push({ url: img.trim(), alt: formData.name });
      }
    });

    // Build variants from selected sizes
    const activeSizes = selectedSizes.length > 0 ? selectedSizes : ["Standard"];
    const variants = activeSizes.map((s, idx) => ({
      size: s,
      color: formData.color.trim() || "Standard",
      sku: `${baseSku}-${s.replace(/\s+/g, "").toUpperCase()}-${idx + 1}`,
      price: Number(formData.price),
      stock: Math.max(0, Number(formData.stockPerSize) || 10),
    }));

    try {
      const payload = {
        name: formData.name.trim(),
        slug: baseSlug,
        sku: baseSku,
        description: formData.description.trim(),
        shortDescription: formData.shortDescription.trim() || undefined,
        price: Number(formData.price),
        compareAtPrice: formData.compareAtPrice ? Number(formData.compareAtPrice) : undefined,
        categoryId: formData.categoryId || undefined,
        collectionId: formData.collectionId || undefined,
        material: formData.material.trim(),
        careInstructions: formData.careInstructions.trim(),
        imageUrl: allImages[0]?.url || undefined,
        images: allImages,
        variants,
        featured: formData.featured,
        isNew: formData.isNew,
        isActive: formData.isActive,
      };

      const res = await fetch("/api/admin/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const json = await res.json();
      if (res.ok && json.success) {
        success(`Product "${formData.name}" created successfully with ${variants.length} size variants!`);
        router.push("/admin/products");
      } else {
        error(json.message || "Failed to create product");
      }
    } catch {
      error("Network error while creating product");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B4633] hover:text-[#35221A] transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[#E7D6C1] pb-4 mb-6">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold font-serif uppercase tracking-wider text-[#35221A]">
              Add New Product Piece
            </h1>
            <p className="text-xs text-[#6B4633] mt-0.5">
              Publish a new garment to the live SIDZIL catalogue with size variants and images.
            </p>
          </div>
          <span className="text-[11px] font-mono uppercase bg-[#E7D6C1] text-[#35221A] font-bold px-3 py-1 rounded-full self-start">
            Step 1 of 1
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Row 1: Title & SKU */}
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
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Base SKU Code *
              </label>
              <input
                type="text"
                required
                value={formData.sku}
                onChange={(e) => setFormData({ ...formData, sku: e.target.value.toUpperCase() })}
                placeholder="SDZ-HD-001"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm font-mono text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              />
            </div>
          </div>

          {/* Row 2: Slug & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                URL Slug *
              </label>
              <input
                type="text"
                required
                value={formData.slug}
                onChange={(e) => setFormData({ ...formData, slug: e.target.value.toLowerCase() })}
                placeholder="heavyweight-boxy-hoodie"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm font-mono text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                placeholder="1999"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Compare Price / Strikethrough (₹)
              </label>
              <input
                type="number"
                min="0"
                value={formData.compareAtPrice}
                onChange={(e) => setFormData({ ...formData, compareAtPrice: e.target.value })}
                placeholder="2499"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              />
            </div>
          </div>

          {/* Row 3: Category & Collection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Category
              </label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              >
                <option value="">Select Category (Optional)</option>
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
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              >
                <option value="">Select Collection (Optional)</option>
                {collections.map((col) => (
                  <option key={col.id} value={col.id}>
                    {col.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Row 4: Primary Image & Additional Gallery */}
          <div className="p-4 bg-[#F7F0E6] rounded-xl border border-[#E7D6C1] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-xs font-bold uppercase text-[#4B2F23]">
                  Product Images & Gallery
                </label>
                <p className="text-[11px] text-[#6B4633] mt-0.5">
                  Upload pictures directly from your device or paste external URLs.
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="text-xs font-semibold text-[#4B2F23] hover:text-[#35221A] flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add URL Field
              </button>
            </div>

            {/* System File Upload Dropzone / Button */}
            <div className="border-2 border-dashed border-[#B89F87] rounded-xl p-5 bg-[#FAF9F6] text-center hover:bg-[#F1E5D5]/50 transition-colors">
              <input
                type="file"
                id="system-product-pic-input"
                accept="image/*"
                multiple
                onChange={handleSystemFileUpload}
                className="hidden"
                disabled={uploadingImage}
              />
              <label
                htmlFor="system-product-pic-input"
                className="cursor-pointer flex flex-col items-center justify-center gap-2.5"
              >
                <div className="w-11 h-11 rounded-full bg-[#E7D6C1] flex items-center justify-center text-[#4B2F23] shadow-2xs">
                  {uploadingImage ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    <UploadCloud className="w-5 h-5" />
                  )}
                </div>
                <div>
                  <span className="text-xs font-bold text-[#4B2F23] underline decoration-[#B89F87] underline-offset-4">
                    {uploadingImage ? "Uploading from system..." : "Upload Product Picture(s) From System / Device"}
                  </span>
                  <p className="text-[11px] text-[#8C6D58] mt-1">
                    Select PNG, JPG, WEBP, or AVIF from your computer (select multiple files at once)
                  </p>
                </div>
              </label>
            </div>

            {/* Gallery Previews (if any images are present) */}
            {(formData.primaryImage || formData.additionalImages.some(Boolean)) && (
              <div className="pt-2 border-t border-[#E7D6C1]/60">
                <span className="text-[11px] font-bold uppercase text-[#6B4633] block mb-2">
                  Image Gallery Preview ({[formData.primaryImage, ...formData.additionalImages].filter(Boolean).length} pictures):
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {formData.primaryImage && (
                    <div className="relative w-20 h-24 rounded-lg overflow-hidden border-2 border-[#4B2F23] bg-white group shadow-xs">
                      <Image
                        src={formData.primaryImage}
                        alt="Primary"
                        fill
                        sizes="80px"
                        unoptimized={
                          formData.primaryImage.startsWith("data:") ||
                          formData.primaryImage.startsWith("blob:")
                        }
                        className="object-cover"
                      />
                      <span className="absolute top-1 left-1 bg-[#4B2F23] text-white text-[9px] font-bold px-1 rounded shadow-2xs">
                        Main
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const nextAdd = [...formData.additionalImages.filter(Boolean)];
                          const newPrimary = nextAdd[0] || "";
                          setFormData((prev) => ({
                            ...prev,
                            primaryImage: newPrimary,
                            additionalImages: nextAdd.slice(1),
                          }));
                        }}
                        className="absolute bottom-1 right-1 p-1 bg-red-600 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove primary picture"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  )}

                  {formData.additionalImages.filter(Boolean).map((imgUrl, idx) => (
                    <div key={idx} className="relative w-20 h-24 rounded-lg overflow-hidden border border-[#E7D6C1] bg-white group shadow-xs">
                      <Image
                        src={imgUrl}
                        alt={`Gallery #${idx + 2}`}
                        fill
                        sizes="80px"
                        unoptimized={imgUrl.startsWith("data:") || imgUrl.startsWith("blob:")}
                        className="object-cover"
                      />
                      <span className="absolute top-1 left-1 bg-[#8C6D58] text-white text-[9px] font-bold px-1 rounded shadow-2xs">
                        #{idx + 2}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleRemoveImageUrl(idx)}
                        className="absolute bottom-1 right-1 p-1 bg-red-600 text-white rounded opacity-0 group-hover:opacity-100 transition-opacity"
                        title="Remove picture"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Manual URL fallback fields */}
            <div className="pt-2 border-t border-[#E7D6C1]/60 space-y-2">
              <span className="text-[11px] text-[#6B4633] font-semibold block">
                Or enter image URLs manually:
              </span>
              <div>
                <input
                  type="url"
                  value={formData.primaryImage}
                  onChange={(e) => setFormData({ ...formData, primaryImage: e.target.value })}
                  placeholder="Primary Image URL (/uploads/... or https://...)"
                  className="w-full bg-[#FAF9F6] border border-[#E7D6C1] rounded-lg px-3 py-2 text-xs font-mono text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
                />
              </div>

              {formData.additionalImages.map((imgUrl, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="url"
                    value={imgUrl}
                    onChange={(e) => handleUpdateImageUrl(idx, e.target.value)}
                    placeholder={`Gallery Image #${idx + 2} URL`}
                    className="flex-1 bg-[#FAF9F6] border border-[#E7D6C1] rounded-lg px-3 py-2 text-xs font-mono text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemoveImageUrl(idx)}
                    className="p-1.5 text-stone-400 hover:text-red-600 transition"
                    title="Remove image field"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Row 5: Size Variants Selection & Stock Setup */}
          <div className="p-4 rounded-xl bg-[#F7F0E6] border border-[#E7D6C1] space-y-4">
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-[#35221A] mb-1">
                Size Variants Generation
              </h4>
              <p className="text-[11px] text-[#6B4633]">
                Click to select which size variants to create for this silhouette:
              </p>
            </div>

            {/* Size Chips */}
            <div className="flex flex-wrap gap-2">
              {AVAILABLE_SIZES.map((size) => {
                const isSelected = selectedSizes.includes(size);
                return (
                  <button
                    key={size}
                    type="button"
                    onClick={() => toggleSize(size)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center gap-1.5 ${
                      isSelected
                        ? "bg-[#4B2F23] text-[#FAF9F6] shadow-sm"
                        : "bg-[#FAF9F6] text-[#6B4633] border border-[#E7D6C1] hover:bg-[#E7D6C1]"
                    }`}
                  >
                    {isSelected && <Check className="w-3.5 h-3.5 text-[#D4AF37]" />}
                    <span>{size}</span>
                  </button>
                );
              })}
            </div>

            {/* Color & Stock Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#E7D6C1]">
              <div>
                <label className="block text-xs text-[#6B4633] font-semibold mb-1">Colorway Name:</label>
                <input
                  type="text"
                  value={formData.color}
                  onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                  placeholder="e.g. Deep Charcoal / Bone"
                  className="w-full bg-[#FAF9F6] border border-[#E7D6C1] rounded-lg text-xs px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
                />
              </div>

              <div>
                <label className="block text-xs text-[#6B4633] font-semibold mb-1">Initial Stock Per Size:</label>
                <input
                  type="number"
                  min="0"
                  value={formData.stockPerSize}
                  onChange={(e) => setFormData({ ...formData, stockPerSize: e.target.value })}
                  className="w-full bg-[#FAF9F6] border border-[#E7D6C1] rounded-lg text-xs px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
                />
              </div>
            </div>

            <p className="text-[11px] font-mono text-[#8C7B70]">
              Generating <strong>{selectedSizes.length}</strong> inventory variants (
              {selectedSizes.map((s) => `${s} (${formData.stockPerSize} units)`).join(", ")}).
            </p>
          </div>

          {/* Row 6: Description */}
          <div>
            <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
              Full Product Description *
            </label>
            <textarea
              required
              rows={4}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe silhouette, drape, fabric weight, ribbing, and styling notes..."
              className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
            />
          </div>

          {/* Row 7: Material & Care */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Material & Composition
              </label>
              <input
                type="text"
                value={formData.material}
                onChange={(e) => setFormData({ ...formData, material: e.target.value })}
                placeholder="100% Combed Cotton / Heavy French Terry"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Care Instructions
              </label>
              <input
                type="text"
                value={formData.careInstructions}
                onChange={(e) => setFormData({ ...formData, careInstructions: e.target.value })}
                placeholder="Machine wash cold inside out with like colors."
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none focus:border-[#4B2F23]"
              />
            </div>
          </div>

          {/* Row 8: Toggles */}
          <div className="grid grid-cols-3 gap-4 pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B2F23] cursor-pointer">
              <input
                type="checkbox"
                checked={formData.featured}
                onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                className="rounded text-[#4B2F23]"
              />
              Featured Piece
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B2F23] cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isNew}
                onChange={(e) => setFormData({ ...formData, isNew: e.target.checked })}
                className="rounded text-[#4B2F23]"
              />
              Mark as New Drop
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B2F23] cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                className="rounded text-[#4B2F23]"
              />
              Live in Catalogue
            </label>
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] text-xs font-bold tracking-widest uppercase rounded-full transition shadow-md disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Sparkles className="w-4 h-4 text-[#D4AF37]" />
            <span>{submitting ? "PUBLISHING PIECE..." : "PUBLISH PIECE TO CATALOGUE"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
