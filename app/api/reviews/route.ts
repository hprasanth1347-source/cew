import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";

const reviewSchema = z.object({
  productId: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  title: z.string().min(2, "Review title required"),
  comment: z.string().min(5, "Comment must be at least 5 characters"),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) return errorResponse("Please sign in to leave a review.", 401);

    const body = await req.json();
    const validated = reviewSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid review content", 400);
    }

    const { productId, rating, title, comment } = validated.data;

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

    const review = await prisma.review.create({
      data: {
        productId,
        userId: user.id,
        userName: user.name || "SIDZIL Customer",
        rating,
        title,
        comment,
        isVerifiedPurchase,
        isApproved: true,
      },
    });

    return successResponse({ review });
  } catch (err: any) {
    return errorResponse("Failed to submit review", 500);
  }
}
