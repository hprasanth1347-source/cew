import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";
import { rateLimit } from "@/lib/rate-limit";

const createReviewSchema = z.object({
  productId: z.string().min(1).max(50),
  rating: z.number().int().min(1).max(5),
  title: z.string().trim().min(2, "Review title required").max(100),
  comment: z.string().trim().min(5, "Comment must be at least 5 characters").max(2000),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    // 1. Fetch user's existing reviews
    const myReviews = await prisma.review.findMany({
      where: { userId: user.id },
      include: {
        product: {
          include: {
            images: { orderBy: { sortOrder: "asc" }, take: 1 },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    // 2. Identify products purchased in delivered/confirmed orders to find "eligibleToReview"
    const userOrders = await prisma.order.findMany({
      where: {
        userId: user.id,
        status: { in: ["DELIVERED", "CONFIRMED", "SHIPPED"] },
      },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: { orderBy: { sortOrder: "asc" }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
    });

    const reviewedProductIds = new Set(myReviews.map((r) => r.productId));
    const eligibleMap = new Map<
      string,
      {
        productId: string;
        productName: string;
        productSlug: string;
        price: number;
        imageUrl: string;
        orderNumber: string;
      }
    >();

    for (const order of userOrders) {
      for (const item of order.items) {
        const prod = item.variant?.product;
        if (prod && !reviewedProductIds.has(prod.id) && !eligibleMap.has(prod.id)) {
          eligibleMap.set(prod.id, {
            productId: prod.id,
            productName: prod.name,
            productSlug: prod.slug,
            price: prod.price,
            imageUrl: prod.images[0]?.imageUrl || prod.images[0]?.url || "",
            orderNumber: order.orderNumber,
          });
        }
      }
    }

    return successResponse({
      reviews: myReviews.map((r) => ({
        id: r.id,
        productId: r.productId,
        productName: r.product.name,
        productSlug: r.product.slug,
        imageUrl: r.product.images[0]?.imageUrl || r.product.images[0]?.url || "",
        rating: r.rating,
        title: r.title,
        comment: r.comment,
        isVerifiedPurchase: r.isVerifiedPurchase,
        isApproved: r.isApproved,
        createdAt: r.createdAt,
      })),
      eligibleProducts: Array.from(eligibleMap.values()),
    });
  } catch (err: unknown) {
    console.error("Reviews fetch error:", err);
    return errorResponse("Failed to fetch reviews", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`review_submit_${user.id}_${ip}`, 5, 60);
    if (!limiter.success) {
      return errorResponse("Too many reviews submitted. Please wait a minute.", 429);
    }

    const body = await req.json();
    const validated = createReviewSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid review content", 400, validated.error.flatten().fieldErrors);
    }

    const { productId, rating, title, comment } = validated.data;

    // Check product existence
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, name: true, isActive: true },
    });

    if (!product || !product.isActive) {
      return errorResponse("Product is no longer available", 404);
    }

    // Verify purchase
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

    // Prevent duplicate review for the same product
    const existingReview = await prisma.review.findFirst({
      where: { userId: user.id, productId },
    });

    if (existingReview) {
      return errorResponse("You have already reviewed this piece. You can edit your existing review.", 400);
    }

    const cleanTitle = sanitizeInput(title, 100);
    const cleanComment = sanitizeInput(comment, 2000);
    const cleanUserName = sanitizeInput(user.name || "SIDZIL Verified Buyer", 50);

    const review = await prisma.review.create({
      data: {
        productId,
        userId: user.id,
        userName: cleanUserName,
        rating,
        title: cleanTitle,
        comment: cleanComment,
        isVerifiedPurchase,
        isApproved: true,
      },
    });

    return successResponse({
      review,
      message: "Your review has been published.",
    });
  } catch (err: unknown) {
    console.error("Review creation error:", err);
    return errorResponse("Failed to submit review", 500);
  }
}
