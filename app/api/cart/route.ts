import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { calculateCartTotals, getCartOrCreate } from "@/server/cart";
import { getStoreShippingConfig } from "@/server/shipping-config";
import { errorResponse, successResponse } from "@/lib/api-response";

const addItemSchema = z.object({
  variantId: z.string().min(1),
  quantity: z.number().int().min(1).default(1),
  guestId: z.string().optional(),
});

const updateItemSchema = z.object({
  itemId: z.string().min(1),
  quantity: z.number().int().min(0),
  guestId: z.string().optional(),
});

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const guestId = searchParams.get("guestId") || undefined;

    const shippingConfig = await getStoreShippingConfig();

    if (!user && !guestId) {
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

    const cart = await getCartOrCreate(user?.id, guestId);
    if (!cart) {
      return errorResponse("Cart unavailable", 400);
    }

    const calculation = calculateCartTotals(cart.items, 0, shippingConfig);
    return successResponse({ cartId: cart.id, ...calculation });
  } catch (err: unknown) {
    console.error("Cart GET error:", err);
    return errorResponse("Failed to fetch cart", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const validated = addItemSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid cart item data", 400);
    }

    const { variantId, quantity, guestId } = validated.data;
    if (!user && !guestId) {
      return errorResponse("Session identifier required", 400);
    }

    // Verify variant existence and stock
    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });

    if (!variant || !variant.product.isActive || variant.product.deletedAt || variant.price <= 0) {
      return errorResponse("Product or variant is no longer available", 404);
    }

    if (variant.stock < quantity) {
      return errorResponse(`Only ${variant.stock} units available in stock.`, 400);
    }

    const cart = await getCartOrCreate(user?.id, guestId);
    if (!cart) return errorResponse("Could not locate cart", 400);

    const existing = await prisma.cartItem.findUnique({
      where: { cartId_variantId: { cartId: cart.id, variantId } },
    });

    const newQuantity = (existing?.quantity || 0) + quantity;
    if (newQuantity > variant.stock) {
      return errorResponse(`Cannot add more than ${variant.stock} available units.`, 400);
    }

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: newQuantity },
      });
    } else {
      await prisma.cartItem.create({
        data: { cartId: cart.id, variantId, quantity },
      });
    }

    // Return fresh recalculated cart
    const [updatedCart, shippingConfig] = await Promise.all([
      getCartOrCreate(user?.id, guestId),
      getStoreShippingConfig(),
    ]);
    const calculation = calculateCartTotals(updatedCart!.items, 0, shippingConfig);

    return successResponse({ cartId: cart.id, ...calculation });
  } catch (err: unknown) {
    console.error("Cart POST error:", err);
    return errorResponse("Failed to add item to cart", 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const validated = updateItemSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid cart update data", 400);
    }

    const { itemId, quantity, guestId } = validated.data;
    const cart = await getCartOrCreate(user?.id, guestId);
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

      if (!item) return errorResponse("Item not found in cart", 404);

      if (quantity > item.variant.stock) {
        return errorResponse(`Only ${item.variant.stock} units available in stock.`, 400);
      }

      await prisma.cartItem.update({
        where: { id: itemId },
        data: { quantity },
      });
    }

    const [updatedCart, shippingConfig] = await Promise.all([
      getCartOrCreate(user?.id, guestId),
      getStoreShippingConfig(),
    ]);
    const calculation = calculateCartTotals(updatedCart!.items, 0, shippingConfig);

    return successResponse({ cartId: cart.id, ...calculation });
  } catch (err: unknown) {
    console.error("Cart PATCH error:", err);
    return errorResponse("Failed to update cart", 500);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const { searchParams } = new URL(req.url);
    const itemId = searchParams.get("itemId");
    const guestId = searchParams.get("guestId") || undefined;

    if (!itemId) return errorResponse("Item ID required", 400);

    const cart = await getCartOrCreate(user?.id, guestId);
    if (!cart) return errorResponse("Cart not found", 404);

    await prisma.cartItem.deleteMany({
      where: { id: itemId, cartId: cart.id },
    });

    const [updatedCart, shippingConfig] = await Promise.all([
      getCartOrCreate(user?.id, guestId),
      getStoreShippingConfig(),
    ]);
    const calculation = calculateCartTotals(updatedCart!.items, 0, shippingConfig);

    return successResponse({ cartId: cart.id, ...calculation });
  } catch (err: unknown) {
    console.error("Cart DELETE error:", err);
    return errorResponse("Failed to remove item", 500);
  }
}
