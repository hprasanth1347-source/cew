"use client";

import { useEffect, useState } from "react";
import { Layers, AlertTriangle, CheckCircle, RefreshCw, Save, Search } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface VariantItem {
  id: string;
  size: string;
  color: string;
  sku: string;
  stock: number;
  price: number;
  product: {
    id: string;
    name: string;
    slug: string;
    images: { url: string; alt?: string }[];
  };
}

export default function AdminInventoryPage() {
  const [variants, setVariants] = useState<VariantItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [stockEdits, setStockEdits] = useState<{ [id: string]: number }>({});
  const [filterLow, setFilterLow] = useState(false);
  const [search, setSearch] = useState("");
  const { showToast } = useToast();

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const url = filterLow ? "/api/admin/inventory?lowStock=true" : "/api/admin/inventory";
      const res = await fetch(url);
      const data = await res.json();
      if (data.success) {
        setVariants(data.data.variants);
        const initial: { [id: string]: number } = {};
        data.data.variants.forEach((v: VariantItem) => {
          initial[v.id] = v.stock;
        });
        setStockEdits(initial);
      }
    } catch {
      showToast("Failed to load inventory data", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, [filterLow]);

  const handleStockChange = (id: string, val: number) => {
    setStockEdits((prev) => ({ ...prev, [id]: Math.max(0, val) }));
  };

  const saveStock = async (variantId: string) => {
    setSavingId(variantId);
    try {
      const newStock = stockEdits[variantId];
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId,
          newStock: Number(newStock),
          reason: "ADMIN_STOCK_MANAGEMENT",
        }),
      });

      const data = await res.json();
      if (data.success) {
        showToast("Stock updated successfully!", "success");
        setVariants((prev) =>
          prev.map((v) => (v.id === variantId ? { ...v, stock: newStock } : v))
        );
      } else {
        showToast(data.error || "Failed to update stock", "error");
      }
    } catch {
      showToast("Network error updating stock", "error");
    } finally {
      setSavingId(null);
    }
  };

  const filtered = variants.filter((v) => {
    const q = search.toLowerCase();
    return (
      v.product.name.toLowerCase().includes(q) ||
      v.sku.toLowerCase().includes(q) ||
      v.size.toLowerCase().includes(q) ||
      v.color.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Inventory Matrix</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Real-time multi-variant stock balances, low-stock warnings, and transactional audits.
          </p>
        </div>

        <button
          onClick={fetchInventory}
          className="flex items-center gap-2 self-start px-4 py-2 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh Stock
        </button>
      </div>

      {/* Filter Strip */}
      <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B89F87]" />
          <input
            type="text"
            placeholder="Filter by product name, SKU, size, or color..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-11 pr-4 py-2.5 rounded-full border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#6B4633]"
          />
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setFilterLow(false)}
            className={`px-4 py-2 rounded-full text-xs font-semibold tracking-wider transition-colors ${
              !filterLow
                ? "bg-[#4B2F23] text-[#FFF9F1]"
                : "bg-white border border-[#E7D6C1] text-[#6B4633]"
            }`}
          >
            All Stock
          </button>
          <button
            onClick={() => setFilterLow(true)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wider transition-colors ${
              filterLow
                ? "bg-amber-800 text-white"
                : "bg-white border border-[#E7D6C1] text-amber-900"
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            Low Stock Only (≤ 10)
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#F1E5D5]/60 text-xs font-semibold text-[#4B2F23] uppercase tracking-wider border-b border-[#E7D6C1]">
              <tr>
                <th className="py-4 px-6">Product</th>
                <th className="py-4 px-6">SKU</th>
                <th className="py-4 px-6">Variant</th>
                <th className="py-4 px-6">Unit Price</th>
                <th className="py-4 px-6">Current Stock</th>
                <th className="py-4 px-6 text-right">Adjust Stock</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7D6C1]/50 text-[#2B1B14]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#B89F87]">
                    Loading inventory matrix...
                  </td>
                </tr>
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-[#B89F87]">
                    No inventory records match your criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => {
                  const currentEdit = stockEdits[item.id] ?? item.stock;
                  const isChanged = currentEdit !== item.stock;
                  const isLow = item.stock <= 10;
                  const isOut = item.stock === 0;

                  return (
                    <tr key={item.id} className="hover:bg-[#F7F0E6]/50 transition-colors">
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-12 h-14 rounded-lg bg-[#E7D6C1]/40 overflow-hidden flex-shrink-0">
                            {item.product.images[0]?.url ? (
                              <img
                                src={item.product.images[0].url}
                                alt={item.product.name}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center text-xs text-[#B89F87]">
                                SIDZIL
                              </div>
                            )}
                          </div>
                          <div>
                            <p className="font-semibold text-[#2B1B14]">{item.product.name}</p>
                            <p className="text-xs text-[#6B4633] capitalize">{item.product.slug}</p>
                          </div>
                        </div>
                      </td>

                      <td className="py-4 px-6 font-mono text-xs text-[#6B4633]">{item.sku}</td>

                      <td className="py-4 px-6">
                        <span className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#F1E5D5] text-xs font-semibold text-[#4B2F23]">
                          Size: {item.size} | {item.color}
                        </span>
                      </td>

                      <td className="py-4 px-6 font-medium">₹{item.price.toLocaleString("en-IN")}</td>

                      <td className="py-4 px-6">
                        <div className="flex items-center gap-2">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${
                              isOut
                                ? "bg-red-100 text-red-700"
                                : isLow
                                ? "bg-amber-100 text-amber-800"
                                : "bg-emerald-100 text-emerald-800"
                            }`}
                          >
                            {isOut ? "OUT OF STOCK" : isLow ? `LOW: ${item.stock}` : `${item.stock} in stock`}
                          </span>
                        </div>
                      </td>

                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <input
                            type="number"
                            min="0"
                            value={currentEdit}
                            onChange={(e) => handleStockChange(item.id, parseInt(e.target.value) || 0)}
                            className="w-20 px-3 py-1.5 border border-[#E7D6C1] rounded-lg text-center font-bold text-sm bg-white focus:outline-none focus:border-[#4B2F23]"
                          />
                          <button
                            disabled={!isChanged || savingId === item.id}
                            onClick={() => saveStock(item.id)}
                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold tracking-wider uppercase transition-all ${
                              isChanged
                                ? "bg-[#4B2F23] text-white hover:bg-[#35221A]"
                                : "bg-[#E7D6C1]/40 text-[#B89F87] cursor-not-allowed"
                            }`}
                          >
                            <Save className="w-3.5 h-3.5" />
                            {savingId === item.id ? "Saving..." : "Save"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
