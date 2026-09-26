"use client";

import { useEffect, useState } from "react";
import { FolderTree, Plus, Trash2, Package, RefreshCw } from "lucide-react";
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
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const [form, setForm] = useState({
    name: "",
    slug: "",
    description: "",
    image: "",
  });

  const fetchCategories = async () => {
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
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const handleNameChange = (val: string) => {
    const generatedSlug = val
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, "")
      .replace(/[\s_-]+/g, "-")
      .replace(/^-+|-+$/g, "");
    setForm((prev) => ({ ...prev, name: val, slug: generatedSlug }));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.slug.trim()) {
      showToast("Name and slug are required", "error");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (data.success) {
        showToast(`Category "${form.name}" created!`, "success");
        setShowModal(false);
        setForm({ name: "", slug: "", description: "", image: "" });
        fetchCategories();
      } else {
        showToast(data.error || "Failed to create category", "error");
      }
    } catch {
      showToast("Network error creating category", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete category "${name}"?`)) return;

    try {
      const res = await fetch(`/api/admin/categories?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showToast(`Category "${name}" deleted`, "success");
        setCategories((prev) => prev.filter((c) => c.id !== id));
      } else {
        showToast(data.error || "Failed to delete category", "error");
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
            Organize SIDZIL collections across Hoodies, T-Shirts, Cargo Pants, Jackets, Shirts & Accessories.
          </p>
        </div>

        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4B2F23] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#35221A] transition-colors"
        >
          <Plus className="w-4 h-4" />
          Add Category
        </button>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="py-20 text-center text-[#B89F87]">Loading product categories...</div>
      ) : categories.length === 0 ? (
        <div className="py-20 text-center bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl">
          <FolderTree className="w-12 h-12 mx-auto text-[#B89F87] mb-3" />
          <h3 className="font-serif text-lg text-[#2B1B14]">No Categories Available</h3>
          <p className="text-sm text-[#6B4633] mt-1 mb-4">Create your first catalog category.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 flex flex-col justify-between hover:shadow-md transition-shadow relative overflow-hidden"
            >
              <div>
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-serif text-xl font-bold text-[#2B1B14]">{cat.name}</h3>
                    <p className="font-mono text-xs text-[#6B4633]">/collections/{cat.slug}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(cat.id, cat.name)}
                    className="p-1.5 text-stone-400 hover:text-red-600 transition-colors"
                    title="Delete Category"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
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
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-3xl max-w-md w-full p-8 shadow-2xl space-y-6">
            <h2 className="text-2xl font-serif text-[#2B1B14]">Add Product Category</h2>

            <form onSubmit={handleCreate} className="space-y-4">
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
                  {submitting ? "Saving..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
