import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { calculateCartTotals, getCartOrCreate } from "@/server/cart";

export const dynamic = "force-dynamic";

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const itemId = params.id;
    const body = await req.json().catch(() => ({}));
    const requestedVariantId = body.variantId as string | undefined;

    // Verify ownership of the wishlist item
    const wishlistItem = await prisma.wishlistItem.findFirst({
      where: {
        id: itemId,
        wishlist: {
          userId: user.id,
        },
      },
      include: {
        product: {
          include: {
            variants: {
              where: { stock: { gt: 0 } },
              take: 10,
            },
          },
        },
      },
    });

    if (!wishlistItem) {
      return errorResponse("Wishlist item not found", 404);
    }

    let targetVariant = null;
    if (requestedVariantId) {
      targetVariant = wishlistItem.product.variants.find(
        (v) => v.id === requestedVariantId && v.stock > 0
      );
    }

    if (!targetVariant) {
      targetVariant = wishlistItem.product.variants[0];
    }

    if (!targetVariant) {
      return errorResponse("This piece is currently out of stock", 400);
    }

    // Add to user cart
    const cart = await getCartOrCreate(user.id);
    if (!cart) {
      return errorResponse("Cart could not be retrieved", 500);
    }

    const existingCartItem = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId: {
          cartId: cart.id,
          variantId: targetVariant.id,
        },
      },
    });

    if (existingCartItem) {
      if (existingCartItem.quantity < targetVariant.stock) {
        await prisma.cartItem.update({
          where: { id: existingCartItem.id },
          data: { quantity: existingCartItem.quantity + 1 },
        });
      }
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          variantId: targetVariant.id,
          quantity: 1,
        },
      });
    }

    // Remove from wishlist
    await prisma.wishlistItem.delete({
      where: { id: wishlistItem.id },
    });

    const updatedCart = await getCartOrCreate(user.id);
    const cartCalculation = calculateCartTotals(updatedCart!.items);

    return successResponse({
      message: `"${wishlistItem.product.name}" moved to cart`,
      cart: cartCalculation,
    });
  } catch (err: unknown) {
    console.error("Move wishlist to cart error:", err);
    return errorResponse("Failed to move item to cart", 500);
  }
}
