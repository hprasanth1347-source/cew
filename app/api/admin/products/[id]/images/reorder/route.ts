import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/server/admin-guard";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/products/:id/images/reorder
 * Reorders product gallery images by updating sortOrder atomically
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Unauthorized", 401);

  try {
    const productId = params.id;
    const body = await req.json();
    const imageIds = body.imageIds || body.order;

    if (!Array.isArray(imageIds) || imageIds.length === 0) {
      return errorResponse("imageIds array is required", 400);
    }

    await prisma.$transaction(
      imageIds.map((id: string, index: number) =>
        prisma.productImage.updateMany({
          where: { id, productId },
          data: { sortOrder: index, position: index },
        })
      )
    );

    return successResponse({ message: "Images successfully reordered" });
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Failed to reorder images", 500);
  }
}
