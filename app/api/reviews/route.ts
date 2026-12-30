import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { sanitizeInput } from "@/lib/security-guard";

const reviewSchema = z.object({
  productId: z.string().min(1).max(50),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(2, "Review title required").max(100),
  comment: z.string().min(5, "Comment must be at least 5 characters").max(2000),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return errorResponse("Please sign in to leave a review.", 401);

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = await RateLimiters.reviews(ip, user.id);
    if (!limiter.success) {
      return errorResponse("Too many reviews submitted. Please wait a minute.", 429);
    }

    const body = await req.json();
    const validated = reviewSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid review content", 400, validated.error.flatten().fieldErrors);
    }

    const { productId, rating, title, comment } = validated.data;

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    });

    if (!product || !product.isActive) {
      return errorResponse("Product not found or is no longer available", 404);
    }

    // Check if user has purchased this product
    const verifiedOrder = await prisma.order.findFirst({
      where: {
        userId: user.id,
        status: { in: ["DELIVERED", "CONFIRMED", "SHIPPED"] },
        items: {
          some: {
            variant: { productId },
          },
        },
      },
    });

    const isVerifiedPurchase = Boolean(verifiedOrder);

    // Sanitize user inputs to protect against Stored XSS
    const cleanTitle = sanitizeInput(title, 100);
    const cleanComment = sanitizeInput(comment, 2000);

    const review = await prisma.review.create({
      data: {
        productId,
        userId: user.id,
        userName: sanitizeInput(user.name || "SIDZIL Customer", 50),
        rating,
        title: cleanTitle,
        comment: cleanComment,
        isVerifiedPurchase,
        isApproved: true,
      },
    });

    return successResponse({ review });
  } catch (err: unknown) {
    console.error("Review submission error:", err);
    return errorResponse("Failed to submit review", 500);
  }
}
