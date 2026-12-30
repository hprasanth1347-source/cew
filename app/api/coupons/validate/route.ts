import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { validateCoupon } from "@/server/coupons";
import { calculateCartTotals, getCartOrCreate } from "@/server/cart";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";
import { RateLimiters } from "@/lib/rate-limit";
import { sanitizeInput } from "@/lib/security-guard";

const couponValidateSchema = z.object({
  code: z.string().min(2, "Coupon code must be at least 2 characters").max(30),
  guestId: z.string().max(100).optional(),
  items: z
    .array(
      z.object({
        variantId: z.string().min(1),
        quantity: z.number().int().min(1),
      })
    )
    .optional(),
});

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const ip = req.headers.get("x-forwarded-for") || "unknown";

    // Rate limiting to prevent dictionary and brute-force coupon attacks
    const limiter = await RateLimiters.coupon(ip, user?.id);
    if (!limiter.success) {
      return errorResponse("Too many coupon validation attempts. Please wait a minute.", 429);
    }

    const body = await req.json();
    const validated = couponValidateSchema.safeParse(body);

    if (!validated.success) {
      return errorResponse("Invalid coupon request payload", 400, validated.error.flatten().fieldErrors);
    }

    const { code, guestId, items } = validated.data;
    const cleanCode = sanitizeInput(code, 30);

    // Always compute authoritative subtotal server-side from DB variant prices
    let serverSubtotal = 0;

    if (items && items.length > 0) {
      const variantIds = Array.from(new Set(items.map((i) => i.variantId)));
      const variants = await prisma.productVariant.findMany({
        where: { id: { in: variantIds } },
        include: { product: { select: { isActive: true, deletedAt: true } } },
      });
      const variantMap = new Map(variants.map((v) => [v.id, v]));

      for (const item of items) {
        const variant = variantMap.get(item.variantId);
        if (!variant || !variant.product.isActive || variant.product.deletedAt || variant.price <= 0) {
          return errorResponse("One or more cart items are unavailable.", 400);
        }
        serverSubtotal += variant.price * item.quantity;
      }
    } else {
      const cart = await getCartOrCreate(user?.id, guestId);
      if (!cart || cart.items.length === 0) {
        return errorResponse("Your cart is empty.", 400);
      }
      serverSubtotal = calculateCartTotals(cart.items).subtotal;
    }

    const result = await validateCoupon(cleanCode, serverSubtotal, user?.id);
    if (!result.valid) {
      return errorResponse(result.message || "Invalid coupon", 400);
    }

    return successResponse({
      discountAmount: result.discountAmount,
      subtotal: serverSubtotal,
      coupon: result.coupon,
    });
  } catch (err: unknown) {
    console.error("Coupon validation error:", err);
    return errorResponse("Failed to validate coupon", 500);
  }
}
