import React from "react";
import { prisma } from "@/lib/prisma";
import ReviewsClient, { ReviewRecord } from "./ReviewsClient";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviewsRaw = await prisma.review.findMany({
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          images: { take: 1, select: { url: true } },
        },
      },
      user: {
        select: {
          id: true,
          name: true,
          email: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const reviews: ReviewRecord[] = reviewsRaw.map((r) => ({
    id: r.id,
    rating: r.rating,
    title: r.title,
    comment: r.comment,
    userName: r.userName || r.user?.name || "Customer",
    isVerifiedPurchase: r.isVerifiedPurchase,
    isApproved: r.isApproved,
    createdAt: r.createdAt.toISOString(),
    product: {
      id: r.product.id,
      name: r.product.name,
      slug: r.product.slug,
      imageUrl: r.product.images?.[0]?.url,
    },
    user: r.user
      ? {
          id: r.user.id,
          name: r.user.name,
          email: r.user.email,
        }
      : null,
  }));

  return <ReviewsClient initialReviews={reviews} />;
}
