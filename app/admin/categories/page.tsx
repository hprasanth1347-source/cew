"use client";

import { useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  FolderTree,
  Plus,
  Trash2,
  Package,
  Pencil,
  ExternalLink,
  UploadCloud,
  Loader2,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface CategoryItem {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  image: string | null;
  _count: { products: number };
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    image: "",
  });

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories");
      const data = await res.json();
      if (data.success) {
        setCategories(data.data.categories);
      }
    } catch {
      showToast("Failed to fetch categories", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm({ name: "", slug: "", description: "", image: "" });
    setShowModal(true);
  };

  const openEditModal = (cat: CategoryItem) => {
    setEditingId(cat.id);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description || "",
      image: cat.image || "",
    });
    setShowModal(true);
  };

  const handleNameChange = (val: string) => {
    const generatedSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setForm((prev) => ({
      ...prev,
      name: val,
      slug: editingId ? prev.slug : generatedSlug,
    }));
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImage(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", "categories");
      const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.success && data.data?.url) {
        setForm((prev) => ({ ...prev, image: data.data.url }));
        showToast("Category image uploaded", "success");
      } else {
        showToast(data.message || data.error || "Upload failed", "error");
      }
    } catch {
      showToast("Network error uploading image", "error");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.slug.trim()) {
      showToast("Name and slug are required", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        name: form.name.trim(),
        slug: form.slug.trim(),
        description: form.description.trim() || undefined,
        image: form.image.trim() || undefined,
      };

      const res = await fetch("/api/admin/categories", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(
          editingId
            ? `Category "${payload.name}" updated!`
            : `Category "${payload.name}" created!`,
          "success"
        );
        setShowModal(false);
        setEditingId(null);
        setForm({ name: "", slug: "", description: "", image: "" });
        fetchCategories();
      } else {
        showToast(data.message || data.error || "Failed to save category", "error");
      }
    } catch {
      showToast("Network error saving category", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (
      !confirm(
        `Are you sure you want to delete category "${name}"? Any products assigned to this category will be preserved as unassigned.`
      )
    )
      return;

    try {
      const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        showToast(data.data?.message || `Category "${name}" removed successfully`, "success");
        setCategories((prev) => prev.filter((c) => c.id !== id));
      } else {
        showToast(data.message || data.error || "Failed to delete category", "error");
      }
    } catch {
      showToast("Network error deleting category", "error");
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Product Categories</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Organize SIDZIL catalog categories across Hoodies, T-Shirts, Cargo Pants, Jackets, Shirts &amp; Accessories.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4B2F23] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#35221A] transition-colors self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-20 text-center text-[#B89F87]">Loading product categories...</div>
      ) : categories.length === 0 ? (
        <div className="py-20 text-center bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl">
          <FolderTree className="w-12 h-12 mx-auto text-[#B89F87] mb-3" />
          <h3 className="font-serif text-lg text-[#2B1B14]">No Categories Available</h3>
          <p className="text-sm text-[#6B4633] mt-1 mb-4">Create your first catalog category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
            >
              {cat.image && (
                <div className="relative h-36 w-full bg-[#EFE6D6] border-b border-[#E7D6C1]">
                  <Image
                    src={cat.image}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    unoptimized={cat.image.startsWith("data:") || cat.image.startsWith("blob:")}
                    className="object-cover"
                  />
                </div>
              )}

              <div className="p-6 flex-1 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-serif text-xl font-bold text-[#2B1B14]">{cat.name}</h3>
                      <p className="font-mono text-xs text-[#6B4633]">/shop?category={cat.slug}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => openEditModal(cat)}
                        className="p-1.5 text-[#6B4633] hover:text-[#2B1B14] hover:bg-[#E7D6C1]/60 rounded transition-colors"
                        title="Edit Category"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <Link
                        href={`/shop?category=${cat.slug}`}
                        target="_blank"
                        className="p-1.5 text-[#6B4633] hover:text-[#2B1B14] hover:bg-[#E7D6C1]/60 rounded transition-colors"
                        title="View Live Category"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => handleDelete(cat.id, cat.name)}
                        className="p-1.5 text-stone-400 hover:text-red-600 transition-colors"
                        title="Delete Category"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {cat.description && (
                    <p className="text-xs text-[#6B4633] line-clamp-2 mb-4">{cat.description}</p>
                  )}
                </div>

                <div className="border-t border-[#E7D6C1]/60 pt-4 flex items-center justify-between text-xs text-[#4B2F23]">
                  <span className="flex items-center gap-1.5">
                    <Package className="w-3.5 h-3.5 text-[#B89F87]" />
                    <strong>{cat._count.products}</strong> active products
                  </span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6">
            <h2 className="text-2xl font-serif text-[#2B1B14]">
              {editingId ? "Edit Product Category" : "Add Product Category"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                  Category Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Knitwear"
                  value={form.name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                  URL Slug *
                </label>
                <input
                  type="text"
                  required
                  placeholder="knitwear"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm font-mono focus:outline-none focus:border-[#4B2F23]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                  Cover Image URL
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="https://... or upload"
                    value={form.image}
                    onChange={(e) => setForm({ ...form, image: e.target.value })}
                    className="flex-1 px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  />
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-[#B89F87] bg-white text-xs font-semibold text-[#4B2F23] hover:bg-[#F1E5D5] cursor-pointer shrink-0">
                    {uploadingImage ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <UploadCloud className="w-4 h-4" />
                    )}
                    <span>Upload</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadImage}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                  Description
                </label>
                <textarea
                  rows={3}
                  placeholder="Editorial overview of this category..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#E7D6C1]">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-5 py-2.5 rounded-full text-xs font-semibold text-[#6B4633] hover:bg-[#F1E5D5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-6 py-2.5 rounded-full bg-[#4B2F23] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#35221A] disabled:opacity-50"
                >
                  {submitting ? "Saving..." : editingId ? "Update Category" : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
