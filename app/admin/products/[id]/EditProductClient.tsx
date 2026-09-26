"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, Trash2, Eye, Plus, ArrowUp, ArrowDown, Star, Sparkles } from "lucide-react";
import { useToast } from "@/context/ToastContext";
import ProductCard from "@/components/ProductCard";

interface Props {
  initialProduct: any;
  categories: any[];
  collections: any[];
}

interface ProductImageItem {
  id?: string;
  url: string;
  alt: string;
  position: number;
}

export default function EditProductClient({ initialProduct, categories, collections }: Props) {
  const router = useRouter();
  const { showToast } = useToast();
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: initialProduct.name,
    slug: initialProduct.slug,
    sku: initialProduct.sku,
    description: initialProduct.description,
    shortDescription: initialProduct.shortDescription || "",
    price: initialProduct.price,
    compareAtPrice: initialProduct.compareAtPrice || "",
    categoryId: initialProduct.categoryId || "",
    collectionId: initialProduct.collectionId || "",
    featured: initialProduct.featured,
    isNew: initialProduct.isNew,
    isActive: initialProduct.isActive,
    material: initialProduct.material || "",
    careInstructions: initialProduct.careInstructions || "",
  });

  const [images, setImages] = useState<ProductImageItem[]>(
    initialProduct.images && initialProduct.images.length > 0
      ? initialProduct.images.map((img: any, idx: number) => ({
          id: img.id,
          url: img.url,
          alt: img.alt || initialProduct.name,
          position: img.position ?? idx,
        }))
      : []
  );

  const [variants, setVariants] = useState<any[]>(
    initialProduct.variants && initialProduct.variants.length > 0
      ? initialProduct.variants.map((v: any) => ({
          id: v.id,
          size: v.size,
          color: v.color,
          sku: v.sku,
          stock: v.stock,
          price: v.price,
        }))
      : []
  );

  const [newImageUrl, setNewImageUrl] = useState("");
  const [newImageAlt, setNewImageAlt] = useState("");

  const handleAddImage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newImageUrl.trim()) return;

    const newImg: ProductImageItem = {
      url: newImageUrl.trim(),
      alt: newImageAlt.trim() || form.name,
      position: images.length,
    };

    setImages([...images, newImg]);
    setNewImageUrl("");
    setNewImageAlt("");
    showToast("Added image to gallery", "success");
  };

  const handleMoveImage = (index: number, direction: "up" | "down") => {
    const targetIndex = direction === "up" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= images.length) return;

    const updated = [...images];
    const temp = updated[index];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = temp;

    // re-index positions
    const reindexed = updated.map((img, i) => ({ ...img, position: i }));
    setImages(reindexed);
  };

  const handleSetPrimary = (index: number) => {
    if (index === 0) return;
    const updated = [...images];
    const [selected] = updated.splice(index, 1);
    updated.unshift(selected);
    const reindexed = updated.map((img, i) => ({ ...img, position: i }));
    setImages(reindexed);
    showToast("Set as primary image", "success");
  };

  const handleDeleteImage = (index: number) => {
    const updated = images.filter((_, i) => i !== index).map((img, i) => ({ ...img, position: i }));
    setImages(updated);
    showToast("Removed image", "success");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          price: Number(form.price),
          compareAtPrice: form.compareAtPrice ? Number(form.compareAtPrice) : null,
          categoryId: form.categoryId || null,
          collectionId: form.collectionId || null,
          images: images.map((img, idx) => ({
            url: img.url,
            alt: img.alt || form.name,
            position: idx,
          })),
          variants,
        }),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast("Product, variants, and stock updated successfully!", "success");
        router.refresh();
      } else {
        showToast(data.message || data.error || "Failed to update product", "error");
      }
    } catch {
      showToast("Network error updating product", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to permanently delete "${form.name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/products/${initialProduct.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (data.success) {
        showToast("Product deleted successfully", "success");
        router.push("/admin/products");
      } else {
        showToast(data.error || "Failed to delete product", "error");
      }
    } catch {
      showToast("Network error deleting product", "error");
    }
  };

  const getImageLabel = (index: number) => {
    switch (index) {
      case 0:
        return "IMAGE 1 → Primary (Default Grid View)";
      case 1:
        return "IMAGE 2 → Hover Preview (Instant Crossfade)";
      case 2:
        return "IMAGE 3 → Alternate Pose (Progressive Hover/Swipe)";
      case 3:
        return "IMAGE 4 → Detail Shot (Progressive Hover/Swipe)";
      default:
        return `IMAGE ${index + 1} → Gallery View`;
    }
  };

  return (
    <div className="bg-[#FFF9F1] rounded-2xl border border-[#E7D6C1] p-6 sm:p-8 shadow-sm space-y-8">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E7D6C1] pb-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold font-serif text-[#35221A]">
            Edit: {form.name}
          </h1>
          <p className="text-xs text-[#6B4633] mt-0.5 font-mono">SKU: {form.sku}</p>
        </div>

        <div className="flex items-center gap-3">
          <a
            href={`/products/${form.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#B89F87] text-xs font-semibold text-[#4B2F23] hover:bg-[#F1E5D5] transition"
          >
            <Eye className="w-3.5 h-3.5" /> View Live
          </a>

          <button
            type="button"
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-red-300 text-xs font-semibold text-red-700 hover:bg-red-50 transition"
          >
            <Trash2 className="w-3.5 h-3.5" /> Delete
          </button>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Basic Information */}
        <div className="space-y-4">
          <h3 className="text-sm font-mono tracking-widest uppercase text-[#6B4633]">
            1. Core Information
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Product Title *
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                URL Slug *
              </label>
              <input
                type="text"
                required
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] font-mono focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                SKU Code *
              </label>
              <input
                type="text"
                required
                value={form.sku}
                onChange={(e) => setForm({ ...form, sku: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: Number(e.target.value) })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] font-mono focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Original Price (₹)
              </label>
              <input
                type="number"
                value={form.compareAtPrice}
                onChange={(e) => setForm({ ...form, compareAtPrice: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] font-mono focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Image Gallery & Hover Preview Management (Requirement 16) */}
        <div className="space-y-4 pt-4 border-t border-[#E7D6C1]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-mono tracking-widest uppercase text-[#6B4633] flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#6B4633]" />
                2. Product Images & Hover Preview Setup
              </h3>
              <p className="text-xs text-[#8A7A68] mt-0.5">
                Reorder images to control the hover crossfade and multi-image progression.
              </p>
            </div>
            <span className="text-xs font-mono text-[#4B2F23] bg-[#EFE6D6] px-2.5 py-1 rounded">
              {images.length} {images.length === 1 ? "Image" : "Images"}
            </span>
          </div>

          {/* Add Image Row */}
          <div className="p-4 bg-[#F7F0E6] rounded-xl border border-[#E7D6C1] space-y-3">
            <span className="text-xs font-bold text-[#35221A] uppercase tracking-wider block">
              Add Image to Gallery
            </span>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="url"
                placeholder="https://images.unsplash.com/..."
                value={newImageUrl}
                onChange={(e) => setNewImageUrl(e.target.value)}
                className="flex-1 bg-[#FFF9F1] border border-[#D3C4AC] rounded-lg px-3 py-2 text-xs font-mono text-[#35221A] focus:outline-none"
              />
              <input
                type="text"
                placeholder="Alt description (optional)"
                value={newImageAlt}
                onChange={(e) => setNewImageAlt(e.target.value)}
                className="w-full sm:w-56 bg-[#FFF9F1] border border-[#D3C4AC] rounded-lg px-3 py-2 text-xs text-[#35221A] focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddImage}
                className="px-4 py-2 bg-[#35221A] hover:bg-[#6B4633] text-[#FFF9F1] rounded-lg text-xs font-mono tracking-wider uppercase transition flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </div>
          </div>

          {/* Images Grid / List with Reordering */}
          <div className="space-y-3">
            {images.length === 0 ? (
              <p className="text-xs font-mono text-[#8A7A68] p-6 text-center border border-dashed border-[#D3C4AC] rounded-xl">
                No images added yet. Add at least 2 images for the hover preview interaction.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {images.map((img, idx) => (
                  <div
                    key={idx}
                    className="relative bg-white rounded-xl border border-[#E7D6C1] p-3 flex flex-col justify-between overflow-hidden shadow-sm"
                  >
                    {/* Thumbnail */}
                    <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#F7F0E6] rounded-lg mb-2.5">
                      <img
                        src={img.url}
                        alt={img.alt}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-2 left-2 z-10 text-[9px] font-mono font-bold tracking-widest uppercase bg-[#35221A] text-[#FFF9F1] px-2 py-0.5 rounded">
                        #{idx + 1}
                      </span>
                    </div>

                    {/* Role Label */}
                    <span className="text-[10px] font-mono tracking-wider uppercase text-[#6B4633] font-semibold mb-2 line-clamp-1">
                      {getImageLabel(idx)}
                    </span>

                    {/* Controls */}
                    <div className="flex items-center justify-between gap-1 pt-2 border-t border-[#F1E5D5]">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveImage(idx, "up")}
                          title="Move Left / Earlier"
                          className="p-1 rounded bg-[#F7F0E6] text-[#35221A] hover:bg-[#E7D6C1] disabled:opacity-30"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === images.length - 1}
                          onClick={() => handleMoveImage(idx, "down")}
                          title="Move Right / Later"
                          className="p-1 rounded bg-[#F7F0E6] text-[#35221A] hover:bg-[#E7D6C1] disabled:opacity-30"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        {idx !== 0 && (
                          <button
                            type="button"
                            onClick={() => handleSetPrimary(idx)}
                            title="Make Primary"
                            className="p-1 rounded bg-[#F7F0E6] text-amber-700 hover:bg-amber-100"
                          >
                            <Star className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleDeleteImage(idx)}
                        className="p-1 rounded text-red-600 hover:bg-red-50"
                        title="Delete image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Live Hover Preview Widget */}
          {images.length > 0 && (
            <div className="p-4 bg-[#EFE6D6]/60 rounded-xl border border-[#D3C4AC] mt-4">
              <div className="flex items-center justify-between mb-3">
                <span className="text-xs font-mono uppercase tracking-wider text-[#35221A] font-bold flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#6B4633]" />
                  Live Hover Preview Test
                </span>
                <span className="text-[10px] font-mono text-[#8A7A68]">
                  Hover over the card below to test image crossfade & parallax
                </span>
              </div>
              <div className="max-w-xs mx-auto">
                <ProductCard
                  id={initialProduct.id}
                  name={form.name}
                  slug={form.slug}
                  price={Number(form.price)}
                  comparePrice={form.compareAtPrice ? Number(form.compareAtPrice) : null}
                  images={images}
                  isNew={form.isNew}
                  featured={form.featured}
                  variants={initialProduct.variants}
                />
              </div>
            </div>
          )}
        </div>

        {/* Section 3: Taxonomy & Descriptions */}
        <div className="space-y-4 pt-4 border-t border-[#E7D6C1]">
          <h3 className="text-sm font-mono tracking-widest uppercase text-[#6B4633]">
            3. Classification & Details
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Category
              </label>
              <select
                value={form.categoryId}
                onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A]"
              >
                <option value="">None</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Collection
              </label>
              <select
                value={form.collectionId}
                onChange={(e) => setForm({ ...form, collectionId: e.target.value })}
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A]"
              >
                <option value="">None</option>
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
              Full Description *
            </label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Material & Composition
              </label>
              <input
                type="text"
                value={form.material}
                onChange={(e) => setForm({ ...form, material: e.target.value })}
                placeholder="100% Combed Heavy Cotton (400 GSM)"
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-[#4B2F23] mb-1.5">
                Care Instructions
              </label>
              <input
                type="text"
                value={form.careInstructions}
                onChange={(e) => setForm({ ...form, careInstructions: e.target.value })}
                placeholder="Machine wash cold inside-out. Hang dry."
                className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg px-3.5 py-2.5 text-sm text-[#35221A] focus:outline-none"
              />
            </div>
          </div>

          {/* Toggles */}
          <div className="grid grid-cols-3 gap-4 pt-2">
            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B2F23] cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="rounded text-[#4B2F23] focus:ring-0"
              />
              Featured on Home
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B2F23] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isNew}
                onChange={(e) => setForm({ ...form, isNew: e.target.checked })}
                className="rounded text-[#4B2F23] focus:ring-0"
              />
              Mark as New Drop
            </label>

            <label className="flex items-center gap-2 text-xs font-semibold text-[#4B2F23] cursor-pointer">
              <input
                type="checkbox"
                checked={form.isActive}
                onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                className="rounded text-[#4B2F23] focus:ring-0"
              />
              Live in Catalog
            </label>
          </div>
        </div>

        {/* Variant Stock & Pricing Editor */}
        {variants.length > 0 && (
          <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 sm:p-8 space-y-4">
            <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-3">
              <div>
                <h2 className="text-lg font-serif text-[#2B1B14] font-bold">
                  Variant Sizes & Inventory Stock
                </h2>
                <p className="text-xs text-[#6B4633] mt-0.5">
                  Update inventory counts and individual variant pricing.
                </p>
              </div>
              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-full bg-[#E7D6C1] text-[#35221A]">
                {variants.length} Sizes
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#6B4633] text-[#35221A] font-bold">
                    <th className="py-2 px-3">Size</th>
                    <th className="py-2 px-3">Color</th>
                    <th className="py-2 px-3">SKU</th>
                    <th className="py-2 px-3">Price (₹)</th>
                    <th className="py-2 px-3">Units In Stock</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7D6C1]">
                  {variants.map((v, idx) => (
                    <tr key={v.id || idx} className="hover:bg-[#F7F0E6]">
                      <td className="py-2.5 px-3 font-bold text-[#35221A]">{v.size}</td>
                      <td className="py-2.5 px-3 text-[#6B4633]">{v.color}</td>
                      <td className="py-2.5 px-3 font-mono text-[#8C7B70]">{v.sku}</td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          value={v.price}
                          onChange={(e) => {
                            const updated = [...variants];
                            updated[idx].price = Number(e.target.value);
                            setVariants(updated);
                          }}
                          className="w-24 bg-[#F7F0E6] border border-[#E7D6C1] rounded px-2 py-1 text-xs text-[#35221A] font-bold focus:outline-none"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="number"
                          min={0}
                          value={v.stock}
                          onChange={(e) => {
                            const updated = [...variants];
                            updated[idx].stock = Math.max(0, Number(e.target.value));
                            setVariants(updated);
                          }}
                          className="w-24 bg-[#F7F0E6] border border-[#E7D6C1] rounded px-2 py-1 text-xs text-[#35221A] font-bold focus:outline-none"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Submit */}
        <button
          type="submit"
          disabled={submitting}
          className="flex items-center justify-center gap-2 w-full py-4 bg-[#35221A] hover:bg-[#6B4633] text-[#FFF9F1] text-xs font-mono tracking-widest uppercase transition shadow-md disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          {submitting ? "Updating..." : "Save Product & Image Changes"}
        </button>
      </form>
    </div>
  );
}
