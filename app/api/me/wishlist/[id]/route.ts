import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const itemId = params.id;
    if (!itemId) {
      return errorResponse("Item ID required", 400);
    }

    // Verify ownership of the item via wishlist
    const item = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        wishlist: {
          userId: user.id,
        },
      },
    });

    if (!item) {
      return errorResponse("Wishlist item not found or unauthorized", 404);
    }

    await prisma.wishlistItem.delete({
      where: { id: item.id },
    });

    return successResponse({ message: "Item removed from wishlist" });
  } catch (err: unknown) {
    console.error("Wishlist remove error:", err);
    return errorResponse("Failed to remove item", 500);
  }
}
