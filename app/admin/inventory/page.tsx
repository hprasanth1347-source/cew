"use client";

import React, { useCallback, useEffect, useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Package,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
  Save,
  Search,
  Download,
  Plus,
  Minus,
  History,
  DollarSign,
  Check,
  X,
  ExternalLink,
  Zap,
} from "lucide-react";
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
    category?: { id: string; name: string } | null;
    images: { url: string; alt?: string }[];
  };
}

interface TransactionItem {
  id: string;
  change: number;
  reason: string;
  previousStock: number;
  newStock: number;
  createdAt: string;
  variant: {
    id: string;
    sku: string;
    size: string;
    color: string;
    product: {
      name: string;
      slug: string;
    };
  };
}

type MainView = "inventory" | "history";
type FilterStatus = "all" | "low" | "out" | "healthy";

export default function AdminInventoryPage() {
  const [variants, setVariants] = useState<VariantItem[]>([]);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Simple View Navigation
  const [activeView, setActiveView] = useState<MainView>("inventory");

  // Filter & Search
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortBy, setSortBy] = useState<"lowest" | "highest" | "name">("lowest");

  // Inline Stock Edit State (variantId -> number)
  const [edits, setEdits] = useState<{ [id: string]: number }>({});
  const [savingId, setSavingId] = useState<string | null>(null);
  const [savedId, setSavedId] = useState<string | null>(null);

  // Bulk Selection
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkNumber, setBulkNumber] = useState(15);
  const [isBulkSaving, setIsBulkSaving] = useState(false);

  // Restock Modal
  const [showRestockModal, setShowRestockModal] = useState(false);
  const [restockAmount, setRestockAmount] = useState(15);

  const { showToast } = useToast();

  // Load Inventory Data
  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/inventory");
      const json = await res.json();
      if (json.success && json.data) {
        setVariants(json.data.variants || []);
        setTransactions(json.data.transactions || []);
        const initialEdits: { [id: string]: number } = {};
        (json.data.variants || []).forEach((v: VariantItem) => {
          initialEdits[v.id] = v.stock;
        });
        setEdits(initialEdits);
      } else {
        showToast(json.message || json.error || "Failed to load inventory", "error");
      }
    } catch {
      showToast("Network error loading inventory", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Summary Metrics
  const metrics = useMemo(() => {
    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;
    const categories = new Set<string>();

    variants.forEach((v) => {
      totalUnits += v.stock;
      totalValue += v.stock * v.price;
      if (v.stock === 0) outCount++;
      else if (v.stock <= 10) lowCount++;
      if (v.product?.category?.name) categories.add(v.product.category.name);
    });

    return {
      totalUnits,
      totalValue,
      lowCount,
      outCount,
      totalVariants: variants.length,
      categories: Array.from(categories),
    };
  }, [variants]);

  // Stepper handlers
  const handleStep = (id: string, step: number) => {
    setEdits((prev) => {
      const curr = prev[id] ?? 0;
      return { ...prev, [id]: Math.max(0, curr + step) };
    });
  };

  const handleInputChange = (id: string, val: string) => {
    const num = parseInt(val);
    setEdits((prev) => ({ ...prev, [id]: isNaN(num) ? 0 : Math.max(0, num) }));
  };

  // Save single stock change
  const saveSingle = async (variantId: string) => {
    const newStock = edits[variantId];
    if (newStock === undefined) return;

    setSavingId(variantId);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          variantId,
          newStock,
          reason: "MANUAL_ADJUSTMENT",
        }),
      });

      const json = await res.json();
      if (json.success) {
        showToast("Stock updated", "success");
        setVariants((prev) =>
          prev.map((v) => (v.id === variantId ? { ...v, stock: newStock } : v))
        );
        setSavedId(variantId);
        setTimeout(() => setSavedId(null), 2000);
      } else {
        showToast(json.message || json.error || "Failed to update", "error");
      }
    } catch {
      showToast("Error updating stock", "error");
    } finally {
      setSavingId(null);
    }
  };

  // Quick Restock all low or depleted
  const handleQuickRestockDepleted = async (targetStock: number) => {
    const depleted = variants.filter((v) => v.stock === 0);
    if (depleted.length === 0) {
      showToast("No depleted items to restock!", "info");
      return;
    }

    setIsBulkSaving(true);
    try {
      const items = depleted.map((v) => ({
        variantId: v.id,
        newStock: targetStock,
        reason: "RESTOCK_DEPLETED",
      }));

      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      const json = await res.json();
      if (json.success) {
        showToast(`Restocked ${depleted.length} items to ${targetStock} units!`, "success");
        setVariants((prev) =>
          prev.map((v) => (v.stock === 0 ? { ...v, stock: targetStock } : v))
        );
        setEdits((prev) => {
          const next = { ...prev };
          depleted.forEach((v) => {
            next[v.id] = targetStock;
          });
          return next;
        });
        setShowRestockModal(false);
      } else {
        showToast(json.message || json.error || "Restock failed", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setIsBulkSaving(false);
    }
  };

  // Bulk set selected items
  const handleBulkSetSelected = async () => {
    if (selectedIds.size === 0) return;
    setIsBulkSaving(true);
    try {
      const items = Array.from(selectedIds).map((id) => ({
        variantId: id,
        newStock: bulkNumber,
        reason: "BULK_UPDATE",
      }));

      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items }),
      });

      const json = await res.json();
      if (json.success) {
        showToast(`Updated ${selectedIds.size} items to ${bulkNumber} units`, "success");
        setVariants((prev) =>
          prev.map((v) => (selectedIds.has(v.id) ? { ...v, stock: bulkNumber } : v))
        );
        setEdits((prev) => {
          const next = { ...prev };
          selectedIds.forEach((id) => {
            next[id] = bulkNumber;
          });
          return next;
        });
        setSelectedIds(new Set());
      } else {
        showToast(json.message || json.error || "Bulk update failed", "error");
      }
    } catch {
      showToast("Error updating stock", "error");
    } finally {
      setIsBulkSaving(false);
    }
  };

  // Filtered List
  const filteredList = useMemo(() => {
    return variants
      .filter((v) => {
        // Status filter
        if (statusFilter === "out" && v.stock > 0) return false;
        if (statusFilter === "low" && (v.stock === 0 || v.stock > 10)) return false;
        if (statusFilter === "healthy" && v.stock <= 10) return false;

        // Category filter
        if (categoryFilter !== "all" && v.product?.category?.name !== categoryFilter) {
          return false;
        }

        // Search
        if (search.trim()) {
          const q = search.toLowerCase();
          const matchName = v.product.name.toLowerCase().includes(q);
          const matchSku = v.sku.toLowerCase().includes(q);
          const matchSize = v.size.toLowerCase().includes(q);
          const matchColor = v.color.toLowerCase().includes(q);
          if (!matchName && !matchSku && !matchSize && !matchColor) return false;
        }

        return true;
      })
      .sort((a, b) => {
        if (sortBy === "lowest") return a.stock - b.stock;
        if (sortBy === "highest") return b.stock - a.stock;
        return a.product.name.localeCompare(b.product.name);
      });
  }, [variants, statusFilter, categoryFilter, search, sortBy]);

  // Export to CSV
  const handleExportCSV = () => {
    if (variants.length === 0) return;
    const rows = [
      ["SKU", "Product", "Size", "Color", "Stock", "Unit Price", "Value"],
      ...variants.map((v) => [
        `"${v.sku}"`,
        `"${v.product.name}"`,
        `"${v.size}"`,
        `"${v.color}"`,
        v.stock,
        v.price,
        v.stock * v.price,
      ]),
    ];
    const csv = "data:text/csv;charset=utf-8," + rows.map((r) => r.join(",")).join("\n");
    const link = document.createElement("a");
    link.href = encodeURI(csv);
    link.download = `inventory_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast("CSV downloaded", "success");
  };

  return (
    <div className="space-y-6 pb-20 max-w-7xl mx-auto">
      {/* 1. Header with clean actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#2B1B14] tracking-tight">
            Inventory & Stock
          </h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Easy stock management, quick adjustments, and warehouse balance.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Quick Restock Action */}
          <button
            onClick={() => setShowRestockModal(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-[#D4AF37] text-[#2B1B14] rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#c49f2e] transition-all shadow-xs"
          >
            <Zap className="w-3.5 h-3.5" />
            Quick Restock
          </button>

          {/* Export CSV */}
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white border border-[#E7D6C1] text-[#4B2F23] rounded-xl text-xs font-semibold hover:bg-[#F7F0E6] transition-all shadow-xs"
          >
            <Download className="w-3.5 h-3.5" />
            Export
          </button>

          {/* Refresh */}
          <button
            onClick={loadData}
            disabled={loading}
            className="p-2 bg-white border border-[#E7D6C1] text-[#4B2F23] rounded-xl hover:bg-[#F7F0E6] transition-all shadow-xs disabled:opacity-50"
            title="Refresh Stock"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* 2. Simple & Clean KPI Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        {/* Total Units */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C6D58]">Total Stock</span>
            <Package className="w-4 h-4 text-[#4B2F23]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-serif font-bold text-[#2B1B14]">
              {metrics.totalUnits.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-[#8C6D58] block mt-0.5">
              {metrics.totalVariants} total variants
            </span>
          </div>
        </div>

        {/* Total Valuation */}
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-[#8C6D58]">Stock Valuation</span>
            <DollarSign className="w-4 h-4 text-[#4B2F23]" />
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-serif font-bold text-[#2B1B14]">
              ₹{metrics.totalValue.toLocaleString("en-IN")}
            </span>
            <span className="text-xs text-[#8C6D58] block mt-0.5">Retail inventory value</span>
          </div>
        </div>

        {/* Low Stock (Clickable) */}
        <button
          onClick={() => setStatusFilter(statusFilter === "low" ? "all" : "low")}
          className={`text-left rounded-2xl p-4 sm:p-5 border transition-all shadow-2xs ${
            statusFilter === "low"
              ? "bg-amber-100/70 border-amber-400 ring-2 ring-amber-300"
              : "bg-[#FAF9F6] border-[#E7D6C1] hover:border-amber-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Low Stock (≤10)</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-serif font-bold text-amber-900">
              {metrics.lowCount}
            </span>
            <span className="text-xs text-amber-700 block mt-0.5">Click to filter</span>
          </div>
        </button>

        {/* Out of Stock (Clickable) */}
        <button
          onClick={() => setStatusFilter(statusFilter === "out" ? "all" : "out")}
          className={`text-left rounded-2xl p-4 sm:p-5 border transition-all shadow-2xs ${
            statusFilter === "out"
              ? "bg-red-100/70 border-red-400 ring-2 ring-red-300"
              : "bg-[#FAF9F6] border-[#E7D6C1] hover:border-red-400"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-red-800">Out of Stock</span>
            <AlertCircle className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-2">
            <span className="text-2xl sm:text-3xl font-serif font-bold text-red-700">
              {metrics.outCount}
            </span>
            <span className="text-xs text-red-600 block mt-0.5">Click to filter</span>
          </div>
        </button>
      </div>

      {/* 3. Simple View Switcher (Inventory vs Audit History) */}
      <div className="flex items-center justify-between border-b border-[#E7D6C1]">
        <div className="flex items-center gap-6">
          <button
            onClick={() => setActiveView("inventory")}
            className={`pb-3 text-sm font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeView === "inventory"
                ? "border-[#4B2F23] text-[#2B1B14]"
                : "border-transparent text-[#8C6D58] hover:text-[#2B1B14]"
            }`}
          >
            <Package className="w-4 h-4" />
            Stock List ({variants.length})
          </button>

          <button
            onClick={() => setActiveView("history")}
            className={`pb-3 text-sm font-bold uppercase tracking-wider transition-all flex items-center gap-2 border-b-2 ${
              activeView === "history"
                ? "border-[#4B2F23] text-[#2B1B14]"
                : "border-transparent text-[#8C6D58] hover:text-[#2B1B14]"
            }`}
          >
            <History className="w-4 h-4" />
            Recent Stock Changes ({transactions.length})
          </button>
        </div>
      </div>

      {/* MAIN VIEW 1: INVENTORY MANAGEMENT */}
      {activeView === "inventory" && (
        <div className="space-y-4">
          {/* Simple Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C6D58]" />
              <input
                type="text"
                placeholder="Search by product, SKU, size, or color..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-10 pr-8 py-2 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23] text-[#2B1B14] placeholder-[#B89F87]"
              />
              {search && (
                <button
                  onClick={() => setSearch("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-[#8C6D58] hover:text-[#2B1B14]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Quick Filter Buttons */}
            <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
              <button
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-2 rounded-xl border transition-all whitespace-nowrap ${
                  statusFilter === "all"
                    ? "bg-[#4B2F23] text-white border-[#4B2F23]"
                    : "bg-white text-[#6B4633] border-[#E7D6C1] hover:bg-[#F7F0E6]"
                }`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter("low")}
                className={`px-3 py-2 rounded-xl border transition-all whitespace-nowrap ${
                  statusFilter === "low"
                    ? "bg-amber-700 text-white border-amber-700"
                    : "bg-white text-amber-800 border-[#E7D6C1] hover:bg-amber-50"
                }`}
              >
                Low (≤10)
              </button>
              <button
                onClick={() => setStatusFilter("out")}
                className={`px-3 py-2 rounded-xl border transition-all whitespace-nowrap ${
                  statusFilter === "out"
                    ? "bg-red-700 text-white border-red-700"
                    : "bg-white text-red-700 border-[#E7D6C1] hover:bg-red-50"
                }`}
              >
                Out of Stock
              </button>

              {/* Category Filter */}
              {metrics.categories.length > 0 && (
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="px-2.5 py-2 rounded-xl border border-[#E7D6C1] bg-white text-[#4B2F23] text-xs font-semibold focus:outline-none"
                >
                  <option value="all">All Categories</option>
                  {metrics.categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}

              {/* Sorter */}
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as "lowest" | "highest" | "name")}
                className="px-2.5 py-2 rounded-xl border border-[#E7D6C1] bg-white text-[#4B2F23] text-xs font-semibold focus:outline-none"
              >
                <option value="lowest">Lowest Stock</option>
                <option value="highest">Highest Stock</option>
                <option value="name">Name (A-Z)</option>
              </select>
            </div>
          </div>

          {/* Simple Multi-Select Banner (Appears only when rows are checked) */}
          {selectedIds.size > 0 && (
            <div className="bg-[#2B1B14] text-white p-3 rounded-xl flex flex-wrap items-center justify-between gap-3 shadow-md">
              <span className="text-xs font-bold text-[#D4AF37]">
                {selectedIds.size} variant{selectedIds.size > 1 ? "s" : ""} selected
              </span>

              <div className="flex items-center gap-2 text-xs">
                <span className="text-[#E7D6C1]">Set stock to:</span>
                <input
                  type="number"
                  min="0"
                  value={bulkNumber}
                  onChange={(e) => setBulkNumber(Math.max(0, parseInt(e.target.value) || 0))}
                  className="w-14 px-2 py-1 rounded bg-white text-[#2B1B14] text-center font-bold text-xs"
                />
                <button
                  onClick={handleBulkSetSelected}
                  disabled={isBulkSaving}
                  className="px-3 py-1 bg-[#D4AF37] text-[#2B1B14] font-bold rounded hover:bg-[#c49f2e] transition-all disabled:opacity-50"
                >
                  {isBulkSaving ? "Saving..." : "Apply to Selected"}
                </button>
                <button
                  onClick={() => setSelectedIds(new Set())}
                  className="text-xs text-[#E7D6C1] hover:text-white underline ml-2"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* Clean & Easy Table */}
          <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#F1E5D5]/70 text-xs font-bold text-[#4B2F23] uppercase tracking-wider border-b border-[#E7D6C1]">
                  <tr>
                    <th className="py-3.5 px-3 w-10 text-center">
                      <input
                        type="checkbox"
                        checked={
                          filteredList.length > 0 && selectedIds.size === filteredList.length
                        }
                        onChange={() => {
                          if (selectedIds.size === filteredList.length) setSelectedIds(new Set());
                          else setSelectedIds(new Set(filteredList.map((v) => v.id)));
                        }}
                        className="w-4 h-4 rounded text-[#4B2F23] focus:ring-[#4B2F23] accent-[#4B2F23] cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-3">Product</th>
                    <th className="py-3.5 px-3">SKU</th>
                    <th className="py-3.5 px-3">Variant</th>
                    <th className="py-3.5 px-3">Price</th>
                    <th className="py-3.5 px-3">Status</th>
                    <th className="py-3.5 px-4 text-right">Quick Stock Adjustment</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E7D6C1]/50 text-[#2B1B14]">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[#8C6D58]">
                        <RefreshCw className="w-5 h-5 animate-spin mx-auto mb-2 text-[#4B2F23]" />
                        Loading inventory...
                      </td>
                    </tr>
                  ) : filteredList.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-12 text-center text-[#8C6D58]">
                        No products match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredList.map((item) => {
                      const editVal = edits[item.id] !== undefined ? edits[item.id] : item.stock;
                      const hasChanged = editVal !== item.stock;
                      const isSaving = savingId === item.id;
                      const isSaved = savedId === item.id;
                      const isSelected = selectedIds.has(item.id);

                      return (
                        <tr
                          key={item.id}
                          className={`transition-colors ${
                            isSelected
                              ? "bg-[#F1E5D5]/50"
                              : item.stock === 0
                              ? "bg-red-50/20 hover:bg-red-50/40"
                              : "hover:bg-[#F7F0E6]/50"
                          }`}
                        >
                          {/* Checkbox */}
                          <td className="py-3.5 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => {
                                const next = new Set(selectedIds);
                                if (next.has(item.id)) next.delete(item.id);
                                else next.add(item.id);
                                setSelectedIds(next);
                              }}
                              className="w-4 h-4 rounded text-[#4B2F23] focus:ring-[#4B2F23] accent-[#4B2F23] cursor-pointer"
                            />
                          </td>

                          {/* Product */}
                          <td className="py-3.5 px-3">
                            <div className="flex items-center gap-3">
                              <div className="relative w-10 h-12 rounded-lg bg-[#E7D6C1]/40 overflow-hidden flex-shrink-0 border border-[#E7D6C1]">
                                {item.product.images[0]?.url ? (
                                  <Image
                                    src={item.product.images[0].url}
                                    alt={item.product.name}
                                    fill
                                    sizes="40px"
                                    unoptimized={
                                      item.product.images[0].url.startsWith("data:") ||
                                      item.product.images[0].url.startsWith("blob:")
                                    }
                                    className="object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#8C6D58]">
                                    SIDZIL
                                  </div>
                                )}
                              </div>
                              <div>
                                <Link
                                  href={`/admin/products/${item.product.id}`}
                                  className="font-semibold text-xs sm:text-sm text-[#2B1B14] hover:underline flex items-center gap-1"
                                >
                                  {item.product.name}
                                  <ExternalLink className="w-3 h-3 text-[#8C6D58]" />
                                </Link>
                                <span className="text-[11px] text-[#8C6D58]">
                                  {item.product.category?.name || "General"}
                                </span>
                              </div>
                            </div>
                          </td>

                          {/* SKU */}
                          <td className="py-3.5 px-3 font-mono text-xs text-[#6B4633]">
                            {item.sku}
                          </td>

                          {/* Variant */}
                          <td className="py-3.5 px-3">
                            <span className="inline-block px-2.5 py-1 rounded-md bg-[#F1E5D5] text-xs font-semibold text-[#4B2F23]">
                              {item.size} · {item.color}
                            </span>
                          </td>

                          {/* Price */}
                          <td className="py-3.5 px-3 font-medium text-xs">
                            ₹{item.price.toLocaleString("en-IN")}
                          </td>

                          {/* Stock Status Badge */}
                          <td className="py-3.5 px-3">
                            {item.stock === 0 ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-600"></span>
                                Out of Stock
                              </span>
                            ) : item.stock <= 10 ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
                                Low: {item.stock} left
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                                {item.stock} in stock
                              </span>
                            )}
                          </td>

                          {/* Easy Stepper & Quick Adjustment */}
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-2">
                              {/* Clean Stepper: Minus, Input, Plus */}
                              <div className="flex items-center border border-[#E7D6C1] rounded-lg bg-white overflow-hidden shadow-2xs">
                                <button
                                  type="button"
                                  onClick={() => handleStep(item.id, -1)}
                                  className="px-2 py-1.5 text-[#6B4633] hover:bg-[#F1E5D5] transition-colors border-r border-[#E7D6C1]"
                                  title="Decrease 1"
                                >
                                  <Minus className="w-3.5 h-3.5" />
                                </button>

                                <input
                                  type="number"
                                  min="0"
                                  value={editVal}
                                  onChange={(e) => handleInputChange(item.id, e.target.value)}
                                  className="w-14 text-center font-bold text-sm bg-transparent focus:outline-none text-[#2B1B14]"
                                />

                                <button
                                  type="button"
                                  onClick={() => handleStep(item.id, 1)}
                                  className="px-2 py-1.5 text-[#6B4633] hover:bg-[#F1E5D5] transition-colors border-l border-[#E7D6C1]"
                                  title="Increase 1"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>

                              {/* Quick +5 Chip */}
                              <button
                                type="button"
                                onClick={() => handleStep(item.id, 5)}
                                className="px-2 py-1 bg-[#F1E5D5] hover:bg-[#E7D6C1] text-[#4B2F23] rounded-lg text-xs font-bold transition-colors"
                                title="Add 5"
                              >
                                +5
                              </button>

                              {/* Save Button (Glows when changed) */}
                              <button
                                disabled={!hasChanged || isSaving}
                                onClick={() => saveSingle(item.id)}
                                className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition-all ${
                                  isSaved
                                    ? "bg-emerald-600 text-white"
                                    : hasChanged
                                    ? "bg-[#4B2F23] text-white hover:bg-[#35221A] shadow-xs"
                                    : "bg-[#E7D6C1]/50 text-[#8C6D58] opacity-50 cursor-not-allowed"
                                }`}
                              >
                                {isSaving ? (
                                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                                ) : isSaved ? (
                                  <Check className="w-3.5 h-3.5" />
                                ) : (
                                  <Save className="w-3.5 h-3.5" />
                                )}
                                <span>{isSaved ? "Saved" : "Save"}</span>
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

            {/* Simple count info */}
            <div className="bg-[#F1E5D5]/50 border-t border-[#E7D6C1] px-4 py-2.5 text-xs text-[#6B4633] flex items-center justify-between">
              <span>
                Showing <strong>{filteredList.length}</strong> of{" "}
                <strong>{variants.length}</strong> variants
              </span>
              <span>Use <strong>+</strong> / <strong>-</strong> buttons to adjust stock quickly</span>
            </div>
          </div>
        </div>
      )}

      {/* MAIN VIEW 2: AUDIT / HISTORY */}
      {activeView === "history" && (
        <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl overflow-hidden shadow-2xs">
          <div className="p-4 border-b border-[#E7D6C1] bg-[#F1E5D5]/40 flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#2B1B14]">
              Stock Movement History
            </h2>
            <span className="text-xs text-[#8C6D58]">Latest {transactions.length} transactions</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-[#F1E5D5]/60 text-xs font-bold text-[#4B2F23] uppercase tracking-wider border-b border-[#E7D6C1]">
                <tr>
                  <th className="py-3 px-4">Date & Time</th>
                  <th className="py-3 px-4">Product & SKU</th>
                  <th className="py-3 px-4">Variant</th>
                  <th className="py-3 px-4">Change</th>
                  <th className="py-3 px-4">Stock Movement</th>
                  <th className="py-3 px-4">Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E7D6C1]/50 text-[#2B1B14]">
                {transactions.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 text-center text-[#8C6D58]">
                      No stock transactions recorded yet.
                    </td>
                  </tr>
                ) : (
                  transactions.map((tx) => {
                    const isPos = tx.change > 0;
                    return (
                      <tr key={tx.id} className="hover:bg-[#F7F0E6]/50">
                        <td className="py-3 px-4 text-xs text-[#6B4633]">
                          {new Date(tx.createdAt).toLocaleDateString("en-IN", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </td>
                        <td className="py-3 px-4 font-semibold text-xs text-[#2B1B14]">
                          {tx.variant.product.name}
                          <span className="block font-mono text-[11px] text-[#8C6D58]">
                            {tx.variant.sku}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4B2F23]">
                          {tx.variant.size} · {tx.variant.color}
                        </td>
                        <td className="py-3 px-4">
                          <span
                            className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                              isPos
                                ? "bg-emerald-100 text-emerald-800"
                                : "bg-red-100 text-red-700"
                            }`}
                          >
                            {isPos ? `+${tx.change}` : tx.change}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs font-medium text-[#4B2F23]">
                          {tx.previousStock} &rarr;{" "}
                          <strong className="text-[#2B1B14]">{tx.newStock}</strong>
                        </td>
                        <td className="py-3 px-4">
                          <span className="px-2 py-0.5 rounded bg-[#F1E5D5] text-[#4B2F23] text-[11px] font-semibold uppercase">
                            {tx.reason.replace(/_/g, " ")}
                          </span>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* QUICK RESTOCK MODAL (Simple, User-Friendly) */}
      {showRestockModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-2xs flex items-center justify-center p-4">
          <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl max-w-md w-full p-6 shadow-xl space-y-5 animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-[#E7D6C1] pb-3">
              <div className="flex items-center gap-2">
                <Zap className="w-5 h-5 text-[#D4AF37]" />
                <h3 className="text-lg font-serif font-bold text-[#2B1B14]">Quick Restock</h3>
              </div>
              <button
                onClick={() => setShowRestockModal(false)}
                className="text-[#8C6D58] hover:text-[#2B1B14] p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-[#6B4633]">
              Quickly replenish all items that currently have 0 units in stock.
            </p>

            <div className="bg-white border border-[#E7D6C1] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#8C6D58] font-medium">Currently depleted items:</span>
                <span className="font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded">
                  {metrics.outCount} variants
                </span>
              </div>

              <div className="flex items-center justify-between text-xs pt-2 border-t border-[#E7D6C1]">
                <span className="text-[#4B2F23] font-semibold">Set restock amount to:</span>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="1"
                    value={restockAmount}
                    onChange={(e) => setRestockAmount(Math.max(1, parseInt(e.target.value) || 1))}
                    className="w-16 px-2 py-1 border border-[#E7D6C1] rounded-lg text-center font-bold text-sm"
                  />
                  <span className="text-[#8C6D58]">units</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowRestockModal(false)}
                className="px-4 py-2 border border-[#E7D6C1] text-[#6B4633] rounded-xl text-xs font-semibold hover:bg-[#F1E5D5] transition-colors"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={metrics.outCount === 0 || isBulkSaving}
                onClick={() => handleQuickRestockDepleted(restockAmount)}
                className="px-4 py-2 bg-[#4B2F23] text-white rounded-xl text-xs font-bold uppercase tracking-wider hover:bg-[#35221A] transition-colors shadow-xs disabled:opacity-50"
              >
                {isBulkSaving ? "Restocking..." : `Restock ${metrics.outCount} Items`}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
