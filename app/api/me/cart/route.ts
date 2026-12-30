import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { calculateCartTotals, getCartOrCreate } from "@/server/cart";
import { getStoreShippingConfig } from "@/server/shipping-config";

const updateSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.number().int().min(0).max(20),
});

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const [cart, shippingConfig] = await Promise.all([
      getCartOrCreate(user.id),
      getStoreShippingConfig(),
    ]);
    if (!cart) {
      return successResponse({
        items: [],
        subtotal: 0,
        discount: 0,
        shipping: 0,
        total: 0,
        itemCount: 0,
        freeShippingThreshold: shippingConfig.freeShippingThreshold,
        freeShippingShortfall: shippingConfig.freeShippingThreshold,
      });
    }

    const calculation = calculateCartTotals(cart.items, 0, shippingConfig);
    return successResponse({ cartId: cart.id, ...calculation });
  } catch (err: unknown) {
    console.error("Dashboard cart fetch error:", err);
    return errorResponse("Failed to fetch cart", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const body = await req.json();
    const validated = updateSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid cart update payload", 400);
    }

    const { itemId, quantity } = validated.data;
    const cart = await getCartOrCreate(user.id);
    if (!cart) return errorResponse("Cart not found", 404);

    if (quantity === 0) {
      await prisma.cartItem.deleteMany({
        where: { id: itemId, cartId: cart.id },
      });
    } else {
      const item = await prisma.cartItem.findFirst({
        where: { id: itemId, cartId: cart.id },
        include: { variant: true },
      });

      if (!item) return errorResponse("Item not in cart", 404);

      if (quantity > item.variant.stock) {
        return errorResponse(`Only ${item.variant.stock} units available in stock.`, 400);
      }
      if (item.variant.price <= 0) {
        return errorResponse("This product variant is unavailable.", 400);
      }

      await prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    }

    const [updatedCart, shippingConfig] = await Promise.all([
      getCartOrCreate(user.id),
      getStoreShippingConfig(),
    ]);
    const calculation = calculateCartTotals(updatedCart!.items, 0, shippingConfig);

    return successResponse({ cartId: cart.id, ...calculation });
  } catch (err: unknown) {
    console.error("Dashboard cart update error:", err);
    return errorResponse("Failed to update cart", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get("itemId");
    if (!itemId) return errorResponse("Item ID required", 400);

    const cart = await getCartOrCreate(user.id);
    if (!cart) return errorResponse("Cart not found", 404);

    await prisma.cartItem.deleteMany({
      where: { id: itemId, cartId: cart.id },
    });

    const [updatedCart, shippingConfig] = await Promise.all([
      getCartOrCreate(user.id),
      getStoreShippingConfig(),
    ]);
    const calculation = calculateCartTotals(updatedCart!.items, 0, shippingConfig);

    return successResponse({ cartId: cart.id, ...calculation });
  } catch (err: unknown) {
    console.error("Dashboard cart delete error:", err);
    return errorResponse("Failed to remove item from cart", 500);
  }
}
