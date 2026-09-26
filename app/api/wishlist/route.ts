import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const guestId = searchParams.get("guestId") || undefined;

    if (!user && !guestId) {
      return successResponse({ items: [] });
    }

    const wishlist = await prisma.wishlist.findFirst({
      where: user ? { userId: user.id } : { guestId },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { orderBy: { position: "asc" }, take: 1 },
                variants: { take: 1 },
              },
            },
          },
        },
      },
    });

    const items =
      wishlist?.items.map((item) => ({
        id: item.id,
        productId: item.productId,
        name: item.product.name,
        slug: item.product.slug,
        price: item.product.price,
        compareAtPrice: item.product.compareAtPrice,
        imageUrl: item.product.images[0]?.url || "",
      })) || [];

    return successResponse({ items });
  } catch (err: any) {
    return errorResponse("Failed to fetch wishlist", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const { productId, guestId } = body;

    if (!productId) return errorResponse("Product ID is required", 400);
    if (!user && !guestId) return errorResponse("Identifier required", 400);

    let wishlist = await prisma.wishlist.findFirst({
      where: user ? { userId: user.id } : { guestId },
    });

    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
        data: user ? { userId: user.id } : { guestId: guestId! },
      });
    }

    const existing = await prisma.wishlistItem.findUnique({
      where: {
        wishlistId_productId: {
          wishlistId: wishlist.id,
          productId,
        },
      },
    });

    let isSaved = false;
    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      isSaved = false;
    } else {
      await prisma.wishlistItem.create({
        data: { wishlistId: wishlist.id, productId },
      });
      isSaved = true;
    }

    return successResponse({ isSaved, productId });
  } catch (err: any) {
    console.error("Wishlist error:", err);
    return errorResponse("Failed to update wishlist", 500);
  }
}
