import { NextRequest } from "next/server";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const reviews = await prisma.review.findMany({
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

  return successResponse({ reviews });
}

export async function PATCH(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const { reviewId, isApproved } = await req.json();
    if (!reviewId || typeof isApproved !== "boolean") {
      return errorResponse("Review ID and isApproved flag required", 400);
    }

    const review = await prisma.review.update({
      where: { id: reviewId },
      data: { isApproved },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "REVIEW_MODERATED",
      "Review",
      review.id,
      { isApproved }
    );

    return successResponse({ review });
  } catch {
    return errorResponse("Failed to moderate review", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const { searchParams } = new URL(req.url);
    const reviewId = searchParams.get("id");
    if (!reviewId) return errorResponse("Review ID required", 400);

    await prisma.review.delete({
      where: { id: reviewId },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "REVIEW_DELETED",
      "Review",
      reviewId,
      {}
    );

    return successResponse({ deleted: true });
  } catch {
    return errorResponse("Failed to delete review", 500);
  }
}
