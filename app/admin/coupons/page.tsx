"use client";

import { useCallback, useEffect, useState } from "react";
import { Tag, Plus, Trash2, Calendar, Pencil, Power } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface CouponItem {
  id: string;
  code: string;
  type: "PERCENTAGE" | "FIXED";
  value: number;
  minOrderAmount: number | null;
  maxDiscountAmount: number | null;
  expiresAt: string | null;
  usageLimit: number | null;
  perUserLimit: number;
  isActive: boolean;
  _count: { usages: number };
  createdAt: string;
}

const EMPTY_FORM = {
  code: "",
  type: "PERCENTAGE" as "PERCENTAGE" | "FIXED",
  value: 10,
  minOrderAmount: "",
  maxDiscountAmount: "",
  expiresAt: "",
  usageLimit: "",
  perUserLimit: 1,
  isActive: true,
};

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState<CouponItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const { showToast } = useToast();

  const [form, setForm] = useState(EMPTY_FORM);

  const fetchCoupons = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/coupons");
      const data = await res.json();
      if (data.success) {
        setCoupons(data.data.coupons);
      }
    } catch {
      showToast("Failed to fetch coupons", "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    fetchCoupons();
  }, [fetchCoupons]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowModal(true);
  };

  const openEditModal = (coupon: CouponItem) => {
    setEditingId(coupon.id);
    setForm({
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      minOrderAmount: coupon.minOrderAmount !== null ? String(coupon.minOrderAmount) : "",
      maxDiscountAmount: coupon.maxDiscountAmount !== null ? String(coupon.maxDiscountAmount) : "",
      expiresAt: coupon.expiresAt ? new Date(coupon.expiresAt).toISOString().slice(0, 10) : "",
      usageLimit: coupon.usageLimit !== null ? String(coupon.usageLimit) : "",
      perUserLimit: coupon.perUserLimit,
      isActive: coupon.isActive,
    });
    setShowModal(true);
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim()) {
      showToast("Coupon code is required", "error");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        code: form.code.trim().toUpperCase(),
        type: form.type,
        value: Number(form.value),
        minOrderAmount: form.minOrderAmount ? Number(form.minOrderAmount) : editingId ? null : undefined,
        maxDiscountAmount: form.maxDiscountAmount ? Number(form.maxDiscountAmount) : editingId ? null : undefined,
        expiresAt: form.expiresAt ? new Date(form.expiresAt).toISOString() : editingId ? null : undefined,
        usageLimit: form.usageLimit ? Number(form.usageLimit) : editingId ? null : undefined,
        perUserLimit: Number(form.perUserLimit) || 1,
        isActive: form.isActive,
      };

      const res = await fetch("/api/admin/coupons", {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok && data.success) {
        showToast(
          editingId ? `Coupon ${payload.code} updated!` : `Coupon ${payload.code} created!`,
          "success"
        );
        setShowModal(false);
        setEditingId(null);
        setForm(EMPTY_FORM);
        fetchCoupons();
      } else {
        showToast(data.message || data.error || "Failed to save coupon", "error");
      }
    } catch {
      showToast("Network error saving coupon", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (coupon: CouponItem) => {
    setTogglingId(coupon.id);
    try {
      const res = await fetch("/api/admin/coupons", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: coupon.id, isActive: !coupon.isActive }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCoupons((prev) =>
          prev.map((c) => (c.id === coupon.id ? { ...c, isActive: !coupon.isActive } : c))
        );
        showToast(
          `Coupon ${coupon.code} ${!coupon.isActive ? "activated" : "deactivated"}`,
          "success"
        );
      } else {
        showToast(data.message || data.error || "Failed to update coupon", "error");
      }
    } catch {
      showToast("Network error updating coupon", "error");
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (id: string, code: string) => {
    if (!confirm(`Are you sure you want to delete coupon "${code}"?`)) return;

    try {
      const res = await fetch(`/api/admin/coupons?id=${id}`, { method: "DELETE" });
      const data = await res.json();
      if (res.ok && data.success) {
        if (data.data?.deactivated) {
          showToast(data.data.message || `Coupon ${code} deactivated`, "info");
          setCoupons((prev) => prev.map((c) => (c.id === id ? { ...c, isActive: false } : c)));
        } else {
          showToast(`Coupon ${code} removed`, "success");
          setCoupons((prev) => prev.filter((c) => c.id !== id));
        }
      } else {
        showToast(data.message || data.error || "Failed to delete coupon", "error");
      }
    } catch {
      showToast("Network error deleting coupon", "error");
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Promotions &amp; Coupons</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Create, edit, activate/pause, and track promotional discount campaigns.
          </p>
        </div>

        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#4B2F23] text-white text-xs font-semibold uppercase tracking-wider hover:bg-[#35221A] transition-colors self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create New Coupon
        </button>
      </div>

      {/* Coupon Grid */}
      {loading ? (
        <div className="py-20 text-center text-[#B89F87]">Loading active promotions...</div>
      ) : coupons.length === 0 ? (
        <div className="py-20 text-center bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl">
          <Tag className="w-12 h-12 mx-auto text-[#B89F87] mb-3" />
          <h3 className="font-serif text-lg text-[#2B1B14]">No Coupons Created</h3>
          <p className="text-sm text-[#6B4633] mt-1 mb-4">Launch your first promotional code to drive conversions.</p>
          <button
            onClick={openCreateModal}
            className="px-6 py-2.5 bg-[#4B2F23] text-white text-xs font-semibold uppercase tracking-wider rounded-full"
          >
            Create Coupon
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {coupons.map((coupon) => {
            const isExpired = coupon.expiresAt && new Date(coupon.expiresAt) < new Date();

            return (
              <div
                key={coupon.id}
                className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6 relative overflow-hidden flex flex-col justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#F1E5D5] text-[#4B2F23] font-mono font-bold text-sm tracking-wider">
                      <Tag className="w-3.5 h-3.5" />
                      {coupon.code}
                    </span>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleToggleActive(coupon)}
                        disabled={togglingId === coupon.id}
                        className={`p-1.5 rounded transition-colors ${
                          coupon.isActive
                            ? "text-emerald-700 hover:bg-emerald-50"
                            : "text-stone-400 hover:bg-stone-100"
                        }`}
                        title={coupon.isActive ? "Pause Coupon" : "Activate Coupon"}
                      >
                        <Power className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => openEditModal(coupon)}
                        className="p-1.5 text-[#6B4633] hover:text-[#2B1B14] hover:bg-[#E7D6C1]/60 rounded transition-colors"
                        title="Edit Coupon"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(coupon.id, coupon.code)}
                        className="p-1.5 text-stone-400 hover:text-red-600 transition-colors"
                        title="Delete Coupon"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="text-2xl font-bold text-[#2B1B14] mb-1">
                    {coupon.type === "PERCENTAGE" ? `${coupon.value}% OFF` : `₹${coupon.value} OFF`}
                  </div>

                  <div className="text-xs text-[#6B4633] space-y-1 mb-4">
                    {coupon.minOrderAmount !== null && (
                      <p>• Min. order: ₹{coupon.minOrderAmount.toLocaleString("en-IN")}</p>
                    )}
                    {coupon.maxDiscountAmount !== null && (
                      <p>• Max. cap: ₹{coupon.maxDiscountAmount.toLocaleString("en-IN")}</p>
                    )}
                    {coupon.expiresAt && (
                      <p className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        Expires: {new Date(coupon.expiresAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>

                <div className="border-t border-[#E7D6C1]/60 pt-4 flex items-center justify-between text-xs">
                  <span className="text-[#6B4633]">
                    Used: <strong>{coupon._count.usages}</strong> {coupon.usageLimit ? `/ ${coupon.usageLimit}` : "times"}
                  </span>

                  <span
                    className={`px-2.5 py-0.5 rounded-full font-semibold text-[10px] uppercase tracking-wider ${
                      isExpired
                        ? "bg-stone-200 text-stone-700"
                        : coupon.isActive
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-red-100 text-red-800"
                    }`}
                  >
                    {isExpired ? "EXPIRED" : coupon.isActive ? "ACTIVE" : "INACTIVE"}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-[#FAF9F6] border border-[#E7D6C1] rounded-3xl max-w-lg w-full p-8 shadow-2xl space-y-6">
            <h2 className="text-2xl font-serif text-[#2B1B14]">
              {editingId ? "Edit Discount Coupon" : "Create Discount Coupon"}
            </h2>

            <form onSubmit={handleSaveCoupon} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                  Coupon Code *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. SUMMER25"
                  value={form.code}
                  onChange={(e) => setForm({ ...form, code: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm font-mono uppercase focus:outline-none focus:border-[#4B2F23]"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                    Discount Type
                  </label>
                  <select
                    value={form.type}
                    onChange={(e) => setForm({ ...form, type: e.target.value as "PERCENTAGE" | "FIXED" })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  >
                    <option value="PERCENTAGE">Percentage (%)</option>
                    <option value="FIXED">Fixed Amount (₹)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                    Value *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={form.value}
                    onChange={(e) => setForm({ ...form, value: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                    Min Order Value (₹)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="Optional"
                    value={form.minOrderAmount}
                    onChange={(e) => setForm({ ...form, minOrderAmount: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                    Max Discount Cap (₹)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Optional"
                    value={form.maxDiscountAmount}
                    onChange={(e) => setForm({ ...form, maxDiscountAmount: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                    Usage Limit (Total)
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="Unlimited"
                    value={form.usageLimit}
                    onChange={(e) => setForm({ ...form, usageLimit: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                    Per User Limit
                  </label>
                  <input
                    type="number"
                    min="1"
                    value={form.perUserLimit}
                    onChange={(e) => setForm({ ...form, perUserLimit: Number(e.target.value) })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 items-center">
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-[#6B4633] mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={form.expiresAt}
                    onChange={(e) => setForm({ ...form, expiresAt: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-[#E7D6C1] bg-white text-sm focus:outline-none focus:border-[#4B2F23]"
                  />
                </div>

                <label className="flex items-center gap-2.5 pt-5 text-xs font-semibold text-[#2B1B14] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                    className="w-4 h-4 accent-[#4B2F23] rounded"
                  />
                  Coupon Active Immediately
                </label>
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
                  {submitting ? "Saving..." : editingId ? "Update Coupon" : "Save Coupon"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
