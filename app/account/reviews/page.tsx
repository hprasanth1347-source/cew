"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  Star,
  CheckCircle2,
  Trash2,
  Edit3,
  Package,
  Plus,
} from "lucide-react";
import EmptyState from "@/components/dashboard/EmptyState";
import ConfirmationModal from "@/components/dashboard/ConfirmationModal";
import { ListSkeleton } from "@/components/dashboard/LoadingSkeleton";
import ErrorState from "@/components/dashboard/ErrorState";
import { useToast } from "@/context/ToastContext";

interface CustomerReview {
  id: string;
  productId: string;
  productName: string;
  productSlug: string;
  imageUrl?: string;
  rating: number;
  title: string;
  comment: string;
  isVerifiedPurchase?: boolean;
  createdAt: string;
}

interface EligibleReviewProduct {
  productId: string;
  productName: string;
  productSlug: string;
  price: number;
  imageUrl?: string;
  orderNumber: string;
}

export default function CustomerReviewsPage() {
  const { success, error: toastError } = useToast();

  const [activeTab, setActiveTab] = useState<"MY_REVIEWS" | "ELIGIBLE">("MY_REVIEWS");
  const [reviews, setReviews] = useState<CustomerReview[]>([]);
  const [eligibleProducts, setEligibleProducts] = useState<EligibleReviewProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Review Form Modal State (Create or Edit)
  const [modalOpen, setModalOpen] = useState(false);
  const [targetProduct, setTargetProduct] = useState<{ id: string; name: string } | null>(null);
  const [editingReviewId, setEditingReviewId] = useState<string | null>(null);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Delete modal state
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const fetchReviews = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/me/reviews");
      if (!res.ok) throw new Error("Failed to load reviews");
      const json = await res.json();
      if (json.success) {
        setReviews(json.data.reviews || []);
        setEligibleProducts(json.data.eligibleProducts || []);
      } else {
        throw new Error(json.message || "Failed to load reviews");
      }
    } catch (err: unknown) {
      console.error("Reviews load error:", err);
      setError("Unable to load reviews. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const openWriteModal = (prod: { productId: string; productName: string }) => {
    setEditingReviewId(null);
    setTargetProduct({ id: prod.productId, name: prod.productName });
    setRating(5);
    setTitle("");
    setComment("");
    setModalOpen(true);
  };

  const openEditModal = (r: CustomerReview) => {
    setEditingReviewId(r.id);
    setTargetProduct({ id: r.productId, name: r.productName });
    setRating(r.rating);
    setTitle(r.title);
    setComment(r.comment);
    setModalOpen(true);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetProduct) return;

    setIsSubmitting(true);
    try {
      if (editingReviewId) {
        const res = await fetch(`/api/me/reviews/${editingReviewId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ rating, title, comment }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          success("Review updated successfully");
          setModalOpen(false);
          fetchReviews();
        } else {
          toastError(data.message || "Failed to update review");
        }
      } else {
        const res = await fetch("/api/me/reviews", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            productId: targetProduct.id,
            rating,
            title,
            comment,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          success("Your review has been published");
          setModalOpen(false);
          fetchReviews();
        } else {
          toastError(data.message || "Failed to submit review");
        }
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteReview = async () => {
    if (!deleteConfirmId) return;
    setIsSubmitting(true);
    try {
      const res = await fetch(`/api/me/reviews/${deleteConfirmId}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        success("Review deleted successfully");
        setDeleteConfirmId(null);
        fetchReviews();
      } else {
        toastError(data.message || "Failed to delete review");
      }
    } catch {
      toastError("Network error. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      {/* Header */}
      <div className="border-b border-[#E7D6C1] pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono tracking-[0.25em] uppercase text-[#6B4633] font-bold">
            COMMUNITY & CRAFT
          </span>
          <h2 className="text-2xl sm:text-3xl font-black font-serif text-[#35221A] mt-1 tracking-tight">
            MY REVIEWS & FEEDBACK
          </h2>
          <p className="text-xs text-[#8C7B70] mt-1 font-sans">
            Share your drape, tactile weight, and fit experiences to assist fellow atelier storytellers.
          </p>
        </div>

        {/* Tab switcher */}
        <div className="flex items-center gap-2 self-start sm:self-auto bg-white p-1 rounded-full border border-[#D3C4AC]">
          <button
            onClick={() => setActiveTab("MY_REVIEWS")}
            className={`px-4 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider transition ${
              activeTab === "MY_REVIEWS"
                ? "bg-[#35221A] text-[#FAF9F6] shadow-xs"
                : "text-[#6B4633] hover:text-[#35221A]"
            }`}
          >
            My Reviews ({reviews.length})
          </button>
          <button
            onClick={() => setActiveTab("ELIGIBLE")}
            className={`px-4 py-1.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider transition ${
              activeTab === "ELIGIBLE"
                ? "bg-[#35221A] text-[#FAF9F6] shadow-xs"
                : "text-[#6B4633] hover:text-[#35221A]"
            }`}
          >
            Pieces to Review ({eligibleProducts.length})
          </button>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <ListSkeleton count={3} />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchReviews} />
      ) : activeTab === "MY_REVIEWS" ? (
        reviews.length === 0 ? (
          <EmptyState
            icon={<Star className="w-6 h-6 stroke-[1.5]" />}
            title="No reviews published yet"
            description={
              eligibleProducts.length > 0
                ? "You have pieces from past purchases ready to be reviewed! Switch to 'Pieces to Review' to share your thoughts."
                : "Once your bespoke pieces are delivered, you'll be able to leave verified purchase feedback here."
            }
            actionText={eligibleProducts.length > 0 ? "Review Delivered Pieces" : "Explore Collections"}
            actionHref={eligibleProducts.length > 0 ? undefined : "/shop"}
            onAction={eligibleProducts.length > 0 ? () => setActiveTab("ELIGIBLE") : undefined}
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => {
              const formattedDate = new Date(r.createdAt).toLocaleDateString("en-IN", {
                month: "short",
                day: "numeric",
                year: "numeric",
              });

              return (
                <div
                  key={r.id}
                  className="p-5 sm:p-6 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] shadow-xs flex flex-col sm:flex-row items-start justify-between gap-4"
                >
                  <div className="flex items-start gap-4 flex-1 min-w-0">
                    <div className="relative w-16 h-20 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] overflow-hidden shrink-0">
                      {r.imageUrl ? (
                        <Image
                          src={r.imageUrl}
                          alt={r.productName}
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#B89F87]">
                          <Package className="w-5 h-5 stroke-[1]" />
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/products/${r.productSlug}`}
                          className="text-sm font-bold text-[#35221A] hover:text-[#6B4633] transition truncate"
                        >
                          {r.productName}
                        </Link>
                        {r.isVerifiedPurchase && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EAF3EA] text-[#1E562A] text-[9px] font-mono font-bold uppercase">
                            <CheckCircle2 className="w-3 h-3" />
                            Verified Buyer
                          </span>
                        )}
                      </div>

                      {/* Stars */}
                      <div className="flex items-center gap-1">
                        {Array.from({ length: 5 }).map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3.5 h-3.5 ${
                              i < r.rating
                                ? "fill-[#D4AF37] text-[#D4AF37]"
                                : "text-[#D3C4AC]"
                            }`}
                          />
                        ))}
                        <span className="text-[10px] font-mono text-[#8C7B70] ml-2">
                          {formattedDate}
                        </span>
                      </div>

                      <h4 className="text-xs font-bold text-[#35221A] pt-1">
                        {r.title}
                      </h4>

                      <p className="text-xs text-[#6B4633] font-sans leading-relaxed">
                        {r.comment}
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between border-t sm:border-t-0 pt-3 sm:pt-0 border-[#F1E5D5] gap-3 shrink-0">
                    <button
                      onClick={() => openEditModal(r)}
                      className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#6B4633] hover:text-[#35221A] transition"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      onClick={() => setDeleteConfirmId(r.id)}
                      className="inline-flex items-center gap-1 text-xs font-mono font-semibold text-[#8C7B70] hover:text-[#991B1B] transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : eligibleProducts.length === 0 ? (
        <EmptyState
          icon={<Package className="w-6 h-6 stroke-[1.5]" />}
          title="All caught up on reviews"
          description="You have reviewed all your delivered purchases. When your next order arrives, it will appear here."
          actionText="Explore Atelier Shop"
          actionHref="/shop"
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
          {eligibleProducts.map((prod) => (
            <div
              key={prod.productId}
              className="p-5 rounded-2xl bg-[#FFFFFF] border border-[#E7D6C1] shadow-xs flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-3.5 flex-1 min-w-0">
                <div className="relative w-14 h-16 rounded-xl bg-[#FAF9F6] border border-[#E7D6C1] overflow-hidden shrink-0">
                  {prod.imageUrl ? (
                    <Image
                      src={prod.imageUrl}
                      alt={prod.productName}
                      fill
                      sizes="56px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#B89F87]">
                      <Package className="w-5 h-5 stroke-[1]" />
                    </div>
                  )}
                </div>

                <div className="min-w-0">
                  <h4 className="text-xs sm:text-sm font-bold text-[#35221A] truncate">
                    {prod.productName}
                  </h4>
                  <p className="text-[11px] font-mono text-[#8C7B70]">
                    From Order #{prod.orderNumber}
                  </p>
                  <p className="text-xs font-mono font-bold text-[#4B2F23] mt-1">
                    ₹{prod.price.toLocaleString("en-IN")}
                  </p>
                </div>
              </div>

              <button
                onClick={() => openWriteModal(prod)}
                className="px-4 py-2 rounded-full bg-[#35221A] hover:bg-[#4B2F23] text-[#FAF9F6] text-xs font-mono font-bold tracking-wider uppercase transition active:scale-95 shrink-0 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Review</span>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Review Write / Edit Modal */}
      <ConfirmationModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onConfirm={() => {
          const form = document.getElementById("review-form") as HTMLFormElement;
          if (form) form.requestSubmit();
        }}
        title={editingReviewId ? "Edit Your Review" : "Write a Verified Review"}
        message={targetProduct ? `Piece: ${targetProduct.name}` : ""}
        confirmText={editingReviewId ? "Update Review" : "Publish Review"}
        cancelText="Cancel"
        isLoading={isSubmitting}
      >
        <form id="review-form" onSubmit={handleReviewSubmit} className="space-y-4 text-left pt-2">
          {/* Rating stars picker */}
          <div>
            <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1.5">
              Your Rating *
            </label>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 hover:scale-110 transition active:scale-95"
                >
                  <Star
                    className={`w-6 h-6 ${
                      star <= rating
                        ? "fill-[#D4AF37] text-[#D4AF37]"
                        : "text-[#D3C4AC]"
                    }`}
                  />
                </button>
              ))}
              <span className="text-xs font-mono font-bold text-[#6B4633] ml-2">
                {rating} of 5 Stars
              </span>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
              Headline / Summary *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Exceptional weight, immaculate drape"
              className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl px-3 py-2 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
            />
          </div>

          <div>
            <label className="text-[11px] font-mono font-bold uppercase text-[#35221A] block mb-1">
              Detailed Experience (Drape, Fit, Materiality) *
            </label>
            <textarea
              required
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="How does the fabric feel against skin? How is the drop shoulder proportion? How did it hold after washing?"
              className="w-full text-xs font-sans bg-white border border-[#D3C4AC] rounded-xl p-3 text-[#35221A] focus:outline-none focus:border-[#6B4633]"
            />
          </div>
        </form>
      </ConfirmationModal>

      {/* Delete Confirmation Modal */}
      <ConfirmationModal
        isOpen={Boolean(deleteConfirmId)}
        onClose={() => setDeleteConfirmId(null)}
        onConfirm={handleDeleteReview}
        title="Delete Review?"
        message="Are you sure you wish to delete your review? This action cannot be reversed."
        confirmText="Delete"
        cancelText="Cancel"
        isDestructive={true}
        isLoading={isSubmitting}
      />
    </div>
  );
}
