"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Star,
  RefreshCw,
  Search,
  Trash2,
  ExternalLink,
  ShieldCheck,
  X,
  EyeOff,
  MessageSquare,
} from "lucide-react";
import { useToast } from "@/context/ToastContext";

export interface ReviewRecord {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  userName: string;
  isVerifiedPurchase: boolean;
  isApproved: boolean;
  createdAt: string;
  product: {
    id: string;
    name: string;
    slug: string;
    imageUrl?: string;
  };
  user?: {
    id: string;
    name: string | null;
    email: string;
  } | null;
}

interface Props {
  initialReviews: ReviewRecord[];
}

export default function ReviewsClient({ initialReviews }: Props) {
  const [reviews, setReviews] = useState<ReviewRecord[]>(initialReviews);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "approved" | "hidden">("all");
  const [ratingFilter, setRatingFilter] = useState<number | "all">("all");
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { showToast } = useToast();

  // Metrics summary
  const metrics = useMemo(() => {
    const total = reviews.length;
    const approved = reviews.filter((r) => r.isApproved).length;
    const hidden = total - approved;
    const avg = total > 0 ? (reviews.reduce((sum, r) => sum + r.rating, 0) / total).toFixed(1) : "5.0";

    return { total, approved, hidden, avg };
  }, [reviews]);

  // Refresh
  const refreshReviews = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/admin/reviews");
      const json = await res.json();
      if (json.success && json.data?.reviews) {
        const rawReviews = json.data.reviews as Array<{
          id: string;
          rating: number;
          title: string | null;
          comment: string;
          userName?: string;
          isVerifiedPurchase: boolean;
          isApproved: boolean;
          createdAt: string;
          product: { id: string; name: string; slug: string; images?: Array<{ url: string }> };
          user?: { id: string; name: string | null; email: string } | null;
        }>;
        setReviews(
          rawReviews.map((r) => ({
            id: r.id,
            rating: r.rating,
            title: r.title,
            comment: r.comment,
            userName: r.userName || r.user?.name || "Customer",
            isVerifiedPurchase: r.isVerifiedPurchase,
            isApproved: r.isApproved,
            createdAt: r.createdAt,
            product: {
              id: r.product.id,
              name: r.product.name,
              slug: r.product.slug,
              imageUrl: r.product.images?.[0]?.url,
            },
            user: r.user,
          }))
        );
        showToast("Reviews synced", "success");
      }
    } catch {
      showToast("Failed to refresh", "error");
    } finally {
      setIsRefreshing(false);
    }
  };

  // Toggle Visibility
  const toggleApproval = async (reviewId: string, currentStatus: boolean) => {
    setUpdatingId(reviewId);
    try {
      const res = await fetch("/api/admin/reviews", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reviewId, isApproved: !currentStatus }),
      });
      const data = await res.json();
      if (data.success) {
        showToast(!currentStatus ? "Review published" : "Review hidden", "success");
        setReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, isApproved: !currentStatus } : r))
        );
      } else {
        showToast(data.message || "Failed to update", "error");
      }
    } catch {
      showToast("Network error", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  // Delete
  const handleDelete = async (reviewId: string) => {
    if (!confirm("Are you sure you want to delete this review?")) return;

    setDeletingId(reviewId);
    try {
      const res = await fetch(`/api/admin/reviews?id=${reviewId}`, { method: "DELETE" });
      const data = await res.json();
      if (data.success) {
        showToast("Review deleted", "success");
        setReviews((prev) => prev.filter((r) => r.id !== reviewId));
      } else {
        showToast(data.message || "Failed to delete", "error");
      }
    } catch {
      showToast("Error deleting review", "error");
    } finally {
      setDeletingId(null);
    }
  };

  // Filtered reviews
  const filtered = useMemo(() => {
    return reviews.filter((r) => {
      if (statusFilter === "approved" && !r.isApproved) return false;
      if (statusFilter === "hidden" && r.isApproved) return false;

      if (ratingFilter !== "all" && r.rating !== ratingFilter) return false;

      if (search.trim()) {
        const q = search.toLowerCase();
        const inName = (r.userName || "").toLowerCase().includes(q);
        const inProd = (r.product?.name || "").toLowerCase().includes(q);
        const inComment = (r.comment || "").toLowerCase().includes(q);
        const inTitle = (r.title || "").toLowerCase().includes(q);
        if (!inName && !inProd && !inComment && !inTitle) return false;
      }

      return true;
    });
  }, [reviews, statusFilter, ratingFilter, search]);

  return (
    <div className="space-y-6 pb-20 max-w-5xl mx-auto">
      {/* 1. Header with clear metrics */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-5">
        <div>
          <h1 className="text-2xl sm:text-3xl font-serif text-[#2B1B14] tracking-tight">
            Customer Reviews
          </h1>
          <p className="text-sm text-[#6B4633] mt-0.5">
            Manage product reviews, star ratings, and store visibility.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {/* Quick Metrics Pills */}
          <div className="flex items-center gap-2 bg-[#FAF9F6] border border-[#E7D6C1] px-3 py-1.5 rounded-xl text-xs">
            <span className="text-[#6B4633]">
              <strong>{metrics.total}</strong> Reviews
            </span>
            <span className="text-[#B89F87]">·</span>
            <span className="flex items-center gap-1 text-amber-700 font-bold">
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
              {metrics.avg}
            </span>
            <span className="text-[#B89F87]">·</span>
            <span className="text-emerald-700 font-medium">
              <strong>{metrics.approved}</strong> Published
            </span>
          </div>

          {/* Sync Button */}
          <button
            onClick={refreshReviews}
            disabled={isRefreshing}
            className="p-2 bg-white border border-[#E7D6C1] text-[#4B2F23] rounded-xl hover:bg-[#F7F0E6] transition-colors shadow-2xs disabled:opacity-50"
            title="Refresh reviews"
          >
            <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* 2. Simple Search & Filter Bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Search Input */}
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#8C6D58]" />
          <input
            type="text"
            placeholder="Search by customer, product, or keyword..."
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

        {/* Status Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto text-xs font-semibold">
          <button
            onClick={() => setStatusFilter("all")}
            className={`px-3 py-2 rounded-xl border transition-all whitespace-nowrap ${
              statusFilter === "all"
                ? "bg-[#4B2F23] text-white border-[#4B2F23]"
                : "bg-white text-[#6B4633] border-[#E7D6C1] hover:bg-[#F7F0E6]"
            }`}
          >
            All ({reviews.length})
          </button>
          <button
            onClick={() => setStatusFilter("approved")}
            className={`px-3 py-2 rounded-xl border transition-all whitespace-nowrap ${
              statusFilter === "approved"
                ? "bg-emerald-700 text-white border-emerald-700"
                : "bg-white text-emerald-800 border-[#E7D6C1] hover:bg-emerald-50"
            }`}
          >
            Published ({metrics.approved})
          </button>
          <button
            onClick={() => setStatusFilter("hidden")}
            className={`px-3 py-2 rounded-xl border transition-all whitespace-nowrap ${
              statusFilter === "hidden"
                ? "bg-amber-700 text-white border-amber-700"
                : "bg-white text-amber-800 border-[#E7D6C1] hover:bg-amber-50"
            }`}
          >
            Hidden ({metrics.hidden})
          </button>

          {/* Rating Filter Dropdown */}
          <select
            value={ratingFilter}
            onChange={(e) => setRatingFilter(e.target.value === "all" ? "all" : Number(e.target.value))}
            className="px-2.5 py-2 rounded-xl border border-[#E7D6C1] bg-white text-[#4B2F23] text-xs font-semibold focus:outline-none"
          >
            <option value="all">All Stars</option>
            <option value="5">5 Stars only</option>
            <option value="4">4 Stars only</option>
            <option value="3">3 Stars only</option>
            <option value="2">2 Stars only</option>
            <option value="1">1 Star only</option>
          </select>
        </div>
      </div>

      {/* 3. Neat & Clean Review Cards */}
      {filtered.length === 0 ? (
        <div className="py-16 text-center bg-[#FAF9F6] border border-[#E7D6C1] rounded-2xl p-6">
          <MessageSquare className="w-10 h-10 mx-auto text-[#B89F87] mb-2" />
          <h3 className="font-serif text-base text-[#2B1B14]">No Reviews Found</h3>
          <p className="text-xs text-[#8C6D58] mt-1">Try adjusting your search or status filters.</p>
          {(search || statusFilter !== "all" || ratingFilter !== "all") && (
            <button
              onClick={() => {
                setSearch("");
                setStatusFilter("all");
                setRatingFilter("all");
              }}
              className="mt-3 text-xs font-semibold text-[#4B2F23] underline"
            >
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((rev) => {
            const isUpdating = updatingId === rev.id;
            const isDeleting = deletingId === rev.id;

            return (
              <div
                key={rev.id}
                className={`bg-[#FAF9F6] border rounded-2xl p-4 sm:p-5 transition-all shadow-2xs hover:border-[#B89F87] flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                  !rev.isApproved ? "opacity-75 bg-[#F7F0E6]/60 border-dashed" : "border-[#E7D6C1]"
                }`}
              >
                {/* Left: Product Thumbnail + Review Body */}
                <div className="flex items-start gap-3.5 flex-1 min-w-0">
                  {/* Thumbnail */}
                  <div className="relative w-12 h-14 rounded-lg bg-[#E7D6C1]/40 overflow-hidden flex-shrink-0 border border-[#E7D6C1] mt-0.5">
                    {rev.product.imageUrl ? (
                      <Image
                        src={rev.product.imageUrl}
                        alt={rev.product.name}
                        fill
                        sizes="48px"
                        unoptimized={
                          rev.product.imageUrl.startsWith("data:") ||
                          rev.product.imageUrl.startsWith("blob:")
                        }
                        className="object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[9px] font-bold text-[#8C6D58]">
                        SIDZIL
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="space-y-1 flex-1 min-w-0">
                    {/* Product Name & Rating */}
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/products/${rev.product.slug}`}
                        target="_blank"
                        className="font-bold text-xs text-[#2B1B14] hover:underline flex items-center gap-1 truncate max-w-[240px]"
                      >
                        {rev.product.name}
                        <ExternalLink className="w-3 h-3 text-[#8C6D58]" />
                      </Link>

                      <div className="flex items-center gap-0.5 text-amber-500">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`w-3 h-3 ${
                              s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-stone-300"
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    {/* Review Title & Comment */}
                    {rev.title && (
                      <h4 className="text-xs font-semibold text-[#2B1B14]">{rev.title}</h4>
                    )}
                    <p className="text-xs text-[#6B4633] leading-relaxed line-clamp-3">
                      &ldquo;{rev.comment}&rdquo;
                    </p>

                    {/* Reviewer signature */}
                    <div className="flex items-center gap-2 pt-1 text-[11px] text-[#8C6D58]">
                      <span className="font-semibold text-[#4B2F23]">{rev.userName}</span>
                      {rev.isVerifiedPurchase && (
                        <span className="inline-flex items-center gap-0.5 text-emerald-700 font-medium">
                          <ShieldCheck className="w-3 h-3" /> Verified Buyer
                        </span>
                      )}
                      <span>·</span>
                      <span>
                        {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Quick Visibility Switch & Delete */}
                <div className="flex items-center sm:flex-col sm:items-end justify-between sm:justify-start gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-[#E7D6C1]/50 flex-shrink-0">
                  {/* Status Toggle Button */}
                  <button
                    disabled={isUpdating}
                    onClick={() => toggleApproval(rev.id, rev.isApproved)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shadow-2xs flex items-center gap-1.5 ${
                      rev.isApproved
                        ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                        : "bg-stone-200 text-stone-700 hover:bg-stone-300"
                    }`}
                    title={rev.isApproved ? "Click to hide from store" : "Click to publish on store"}
                  >
                    {isUpdating ? (
                      <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : rev.isApproved ? (
                      <>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                        Published
                      </>
                    ) : (
                      <>
                        <EyeOff className="w-3 h-3" />
                        Hidden
                      </>
                    )}
                  </button>

                  {/* Delete button */}
                  <button
                    disabled={isDeleting}
                    onClick={() => handleDelete(rev.id)}
                    className="p-1.5 text-[#8C6D58] hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors"
                    title="Delete review"
                  >
                    {isDeleting ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
