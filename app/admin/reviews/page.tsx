"use client";

import { useEffect, useState } from "react";
import { Star, CheckCircle, XCircle, RefreshCw, MessageSquare } from "lucide-react";
import { useToast } from "@/context/ToastContext";

interface ReviewItem {
  id: string;
  rating: number;
  title: string | null;
  comment: string;
  isApproved: boolean;
  createdAt: string;
  product: {
    name: string;
    slug: string;
  };
}

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const { showToast } = useToast();

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/reviews");
      const data = await res.json();
      if (data.success) {
        setReviews(data.data.reviews);
      }
    } catch {
      showToast("Failed to fetch reviews", "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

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
        showToast(`Review ${!currentStatus ? "approved" : "hidden"} successfully`, "success");
        setReviews((prev) =>
          prev.map((r) => (r.id === reviewId ? { ...r, isApproved: !currentStatus } : r))
        );
      } else {
        showToast(data.error || "Failed to update review", "error");
      }
    } catch {
      showToast("Network error updating review", "error");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#E7D6C1] pb-6">
        <div>
          <h1 className="text-3xl font-serif tracking-tight text-[#2B1B14]">Product Reviews & Moderation</h1>
          <p className="text-sm text-[#6B4633] mt-1">
            Audit authentic customer feedback, verified purchaser testimonials, and approve store displays.
          </p>
        </div>

        <button
          onClick={fetchReviews}
          className="flex items-center gap-2 self-start px-4 py-2 border border-[#B89F87] rounded-full text-xs font-semibold uppercase tracking-wider text-[#4B2F23] hover:bg-[#F1E5D5] transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {loading ? (
        <div className="py-20 text-center text-[#B89F87]">Loading customer reviews...</div>
      ) : reviews.length === 0 ? (
        <div className="py-20 text-center bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl">
          <MessageSquare className="w-12 h-12 mx-auto text-[#B89F87] mb-3" />
          <h3 className="font-serif text-lg text-[#2B1B14]">No Customer Reviews Yet</h3>
          <p className="text-sm text-[#6B4633] mt-1">Verified reviews submitted by buyers will appear here.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-[#FFF9F1] border border-[#E7D6C1] rounded-2xl p-6 flex flex-col md:flex-row md:items-center justify-between gap-6 hover:shadow-sm transition-shadow"
            >
              <div className="space-y-2 flex-1">
                <div className="flex items-center gap-3">
                  <div className="flex items-center text-amber-500">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-4 h-4 ${
                          s <= rev.rating ? "fill-amber-400 text-amber-400" : "text-stone-300"
                        }`}
                      />
                    ))}
                  </div>

                  <span className="text-xs font-semibold text-[#4B2F23] bg-[#F1E5D5] px-2.5 py-0.5 rounded-full">
                    {rev.product.name}
                  </span>

                  <span className="text-xs text-[#B89F87]">
                    {new Date(rev.createdAt).toLocaleDateString("en-IN", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}
                  </span>
                </div>

                {rev.title && <h3 className="font-semibold text-[#2B1B14]">{rev.title}</h3>}
                <p className="text-sm text-[#6B4633] leading-relaxed">"{rev.comment}"</p>
              </div>

              <div className="flex items-center gap-4 border-t md:border-t-0 pt-4 md:pt-0 border-[#E7D6C1]">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                    rev.isApproved ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                  }`}
                >
                  {rev.isApproved ? "Public" : "Pending Approval"}
                </span>

                <button
                  disabled={updatingId === rev.id}
                  onClick={() => toggleApproval(rev.id, rev.isApproved)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold tracking-wider transition-colors ${
                    rev.isApproved
                      ? "border border-red-300 text-red-700 hover:bg-red-50"
                      : "bg-[#4B2F23] text-white hover:bg-[#35221A]"
                  }`}
                >
                  {rev.isApproved ? (
                    <>
                      <XCircle className="w-3.5 h-3.5" />
                      Hide Review
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-3.5 h-3.5" />
                      Approve Review
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
