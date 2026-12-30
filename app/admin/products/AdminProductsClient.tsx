"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Search, Eye, Trash2, Pencil, Plus } from "lucide-react";
import { useToast } from "@/context/ToastContext";

export interface AdminProductRow {
  id: string;
  name: string;
  slug: string;
  sku: string;
  price: number;
  categoryId: string | null;
  isActive: boolean;
  category?: { name: string } | null;
  images: Array<{ url: string }>;
  variants: Array<{ stock: number }>;
}

export interface AdminCategoryOption {
  id: string;
  name: string;
}

export default function AdminProductsClient({
  initialProducts,
  categories,
}: {
  initialProducts: AdminProductRow[];
  categories: AdminCategoryOption[];
}) {
  const [products, setProducts] = useState(initialProducts);
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState("");
  const { success, error } = useToast();

  const filtered = products.filter((p) => {
    const matchesSearch =
      p.name.toLowerCase().includes(search.toLowerCase()) ||
      p.sku.toLowerCase().includes(search.toLowerCase());
    const matchesCat = !selectedCat || p.categoryId === selectedCat;
    return matchesSearch && matchesCat;
  });

  const toggleStatus = async (id: string, currentActive: boolean) => {
    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isActive: !currentActive }),
      });
      if (res.ok) {
        setProducts(
          products.map((p) => (p.id === id ? { ...p, isActive: !currentActive } : p))
        );
        success(`Product ${!currentActive ? "published" : "hidden"}`);
      } else {
        error("Failed to update status");
      }
    } catch {
      error("Network error");
    }
  };

  const deleteProduct = async (id: string, name: string) => {
    if (!confirm(`Are you sure you want to delete ${name}?`)) return;

    try {
      const res = await fetch(`/api/admin/products/${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setProducts(products.filter((p) => p.id !== id));
        success("Product deleted successfully");
      } else {
        error("Failed to delete product");
      }
    } catch {
      error("Network error");
    }
  };

  return (
    <div className="bg-[#FAF9F6] rounded-2xl border border-[#E7D6C1] p-6 shadow-sm space-y-6">
      {/* Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8C7B70] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by title or SKU..."
            className="w-full bg-[#F7F0E6] border border-[#E7D6C1] rounded-lg pl-10 pr-3 py-2 text-xs text-[#35221A] focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <select
            value={selectedCat}
            onChange={(e) => setSelectedCat(e.target.value)}
            className="bg-[#F7F0E6] border border-[#E7D6C1] text-xs text-[#35221A] px-3 py-2 rounded-lg"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <Link
            href="/admin/products/new"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#4B2F23] hover:bg-[#35221A] text-[#FAF9F6] rounded-lg text-xs font-bold uppercase tracking-wider transition shadow whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Product</span>
          </Link>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead>
            <tr className="border-b border-[#6B4633] text-[#35221A] font-bold">
              <th className="py-2.5 px-3">Product</th>
              <th className="py-2.5 px-3">SKU</th>
              <th className="py-2.5 px-3">Category</th>
              <th className="py-2.5 px-3">Price</th>
              <th className="py-2.5 px-3">Total Stock</th>
              <th className="py-2.5 px-3">Status</th>
              <th className="py-2.5 px-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E7D6C1]">
            {filtered.map((p) => {
              const totalStock = p.variants.reduce((acc: number, v) => acc + v.stock, 0);

              return (
                <tr key={p.id} className="hover:bg-[#F7F0E6]">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-3">
                      <div className="relative w-10 h-12 rounded bg-[#E7D6C1] overflow-hidden shrink-0">
                        {p.images[0]?.url ? (
                          <Image
                            src={p.images[0].url}
                            alt={p.name}
                            fill
                            sizes="40px"
                            unoptimized={
                              p.images[0].url.startsWith("data:") ||
                              p.images[0].url.startsWith("blob:")
                            }
                            className="object-cover"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[8px] font-bold text-[#6B4633]">
                            SIDZIL
                          </div>
                        )}
                      </div>
                      <div>
                        <strong className="text-[#35221A] block">{p.name}</strong>
                        <span className="text-[10px] text-[#6B4633]">
                          {p.variants.length} variant combinations
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-3 px-3 font-mono font-bold text-[#4B2F23]">{p.sku}</td>
                  <td className="py-3 px-3 text-[#6B4633]">{p.category?.name || "Unassigned"}</td>
                  <td className="py-3 px-3 font-bold text-[#35221A]">
                    ₹{p.price.toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-3 font-mono font-bold">
                    <span className={totalStock <= 20 ? "text-amber-800" : "text-[#2B1B14]"}>
                      {totalStock} units
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <button
                      onClick={() => toggleStatus(p.id, p.isActive)}
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase transition ${
                        p.isActive ? "bg-green-100 text-green-800" : "bg-zinc-200 text-zinc-700"
                      }`}
                    >
                      {p.isActive ? "Active / Live" : "Draft / Hidden"}
                    </button>
                  </td>
                  <td className="py-3 px-3 text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Link
                        href={`/admin/products/${p.id}`}
                        className="p-1.5 text-[#6B4633] hover:text-[#35221A] hover:bg-[#E7D6C1]/60 rounded transition"
                        title="Edit Product Details & Stock"
                      >
                        <Pencil className="w-4 h-4" />
                      </Link>
                      <Link
                        href={`/products/${p.slug}`}
                        target="_blank"
                        className="p-1.5 text-[#6B4633] hover:text-[#35221A] hover:bg-[#E7D6C1]/60 rounded transition"
                        title="View Live Page"
                      >
                        <Eye className="w-4 h-4" />
                      </Link>
                      <button
                        onClick={() => deleteProduct(p.id, p.name)}
                        className="p-1.5 text-red-700 hover:text-red-900 hover:bg-red-100/60 rounded transition"
                        title="Delete Product"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
