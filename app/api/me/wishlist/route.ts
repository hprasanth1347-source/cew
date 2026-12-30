import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { rateLimit } from "@/lib/rate-limit";

const wishlistSchema = z.object({
  productId: z.string().min(1).max(50),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const wishlist = await prisma.wishlist.findUnique({
      where: { userId: user.id },
      include: {
        items: {
          include: {
            product: {
              include: {
                images: { orderBy: { sortOrder: "asc" } },
                variants: {
                  select: {
                    id: true,
                    size: true,
                    color: true,
                    price: true,
                    compareAtPrice: true,
                    stock: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    const items =
      wishlist?.items.map((item) => {
        const primaryImage =
          item.product.images.find((img) => img.isPrimary) ||
          item.product.images[0];
        const hasStock = item.product.variants.some((v) => v.stock > 0);

        return {
          id: item.id,
          productId: item.productId,
          name: item.product.name,
          slug: item.product.slug,
          price: item.product.price,
          compareAtPrice: item.product.compareAtPrice,
          shortDescription: item.product.shortDescription,
          imageUrl: primaryImage?.imageUrl || primaryImage?.url || "",
          inStock: hasStock && item.product.isActive,
          variants: item.product.variants,
          createdAt: item.createdAt,
        };
      }) || [];

    return successResponse({ items });
  } catch (err: unknown) {
    console.error("Wishlist fetch error:", err);
    return errorResponse("Failed to fetch wishlist", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`wishlist_toggle_${user.id}_${ip}`, 30, 60);
    if (!limiter.success) {
      return errorResponse("Too many wishlist requests. Please slow down.", 429);
    }

    const body = await req.json();
    const validated = wishlistSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid product ID", 400);
    }

    const { productId } = validated.data;

    // Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
      select: { id: true, isActive: true },
    });

    if (!product || !product.isActive) {
      return errorResponse("Product is unavailable or does not exist", 404);
    }

    let wishlist = await prisma.wishlist.findUnique({
      where: { userId: user.id },
    });

    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
        data: { userId: user.id },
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

    const count = await prisma.wishlistItem.count({
      where: { wishlistId: wishlist.id },
    });

    return successResponse({ isSaved, count, productId });
  } catch (err: unknown) {
    console.error("Wishlist update error:", err);
    return errorResponse("Failed to update wishlist", 500);
  }
}
