import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { sanitizeInput } from "@/lib/security-guard";

const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  title: z.string().trim().min(2).max(100).optional(),
  comment: z.string().trim().min(5).max(2000).optional(),
});

export const dynamic = "force-dynamic";

export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const reviewId = params.id;
    const existing = await prisma.review.findFirst({
      where: { id: reviewId, userId: user.id },
    });

    if (!existing) {
      return errorResponse("Review not found or unauthorized", 404);
    }

    const body = await req.json();
    const validated = updateReviewSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid update data", 400, validated.error.flatten().fieldErrors);
    }

    const updateData: Prisma.ReviewUpdateInput = {};
    if (validated.data.rating !== undefined) updateData.rating = validated.data.rating;
    if (validated.data.title !== undefined) updateData.title = sanitizeInput(validated.data.title, 100);
    if (validated.data.comment !== undefined) updateData.comment = sanitizeInput(validated.data.comment, 2000);

    const updated = await prisma.review.update({
      where: { id: existing.id },
      data: updateData,
    });

    return successResponse({
      review: updated,
      message: "Review updated successfully",
    });
  } catch (err: unknown) {
    console.error("Review update error:", err);
    return errorResponse("Failed to update review", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const reviewId = params.id;
    const existing = await prisma.review.findFirst({
      where: { id: reviewId, userId: user.id },
    });

    if (!existing) {
      return errorResponse("Review not found or unauthorized", 404);
    }

    await prisma.review.delete({
      where: { id: existing.id },
    });

    return successResponse({ message: "Review deleted successfully" });
  } catch (err: unknown) {
    console.error("Review delete error:", err);
    return errorResponse("Failed to delete review", 500);
  }
}
