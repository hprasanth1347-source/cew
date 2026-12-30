import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { rateLimitDistributed } from "@/lib/rate-limit";

const wishlistSchema = z.object({
  productId: z.string().min(1).max(50),
  guestId: z.string().max(100).optional(),
});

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
  } catch {
    return errorResponse("Failed to fetch wishlist", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const ip = req.headers.get("x-forwarded-for") || "unknown";

    const limiter = await rateLimitDistributed(`wishlist_${ip}`, 20, 60);
    if (!limiter.success) {
      return errorResponse("Too many wishlist requests. Please slow down.", 429);
    }

    const body = await req.json();
    const validated = wishlistSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid wishlist payload", 400);
    }

    const { productId, guestId } = validated.data;
    if (!user && !guestId) return errorResponse("Identifier required", 400);

    // Verify product exists in database to prevent orphaned records / DB pollution
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    });

    if (!product || !product.isActive) {
      return errorResponse("Product not found or unavailable", 404);
    }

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
  } catch (err: unknown) {
    console.error("Wishlist error:", err);
    return errorResponse("Failed to update wishlist", 500);
  }
}
