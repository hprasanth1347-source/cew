import { prisma } from "@/lib/prisma";

export interface CartCalculationResult {
  items: Array<{
    id: string;
    variantId: string;
    quantity: number;
    productName: string;
    productSlug: string;
    size: string;
    color: string;
    sku: string;
    price: number;
    totalPrice: number;
    stock: number;
    imageUrl: string;
  }>;
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  itemCount: number;
  freeShippingThreshold: number;
  freeShippingShortfall: number;
}

const FREE_SHIPPING_THRESHOLD = 1499;
const STANDARD_SHIPPING_FEE = 99;

export async function getCartOrCreate(userId?: string, guestId?: string) {
  if (!userId && !guestId) return null;

  let cart = await prisma.cart.findFirst({
    where: userId ? { userId } : { guestId },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                include: {
                  images: { orderBy: { position: "asc" }, take: 1 },
                },
              },
            },
          },
        },
      },
    },
  });

  if (!cart) {
    cart = await prisma.cart.create({
      data: userId ? { userId } : { guestId: guestId! },
      include: {
        items: {
          include: {
            variant: {
              include: {
                product: {
                  include: {
                    images: { orderBy: { position: "asc" }, take: 1 },
                  },
                },
              },
            },
          },
        },
      },
    });
  }

  return cart;
}

export function calculateCartTotals(
  cartItems: Array<{
    id: string;
    variantId: string;
    quantity: number;
    variant: {
      price: number;
      size: string;
      color: string;
      sku: string;
      stock: number;
      product: {
        name: string;
        slug: string;
        images: Array<{ url: string }>;
      };
    };
  }>,
  appliedDiscount: number = 0
): CartCalculationResult {
  let subtotal = 0;
  let itemCount = 0;

  const items = cartItems.map((item) => {
    // Verified real server-side price from variant
    const price = item.variant.price;
    const itemTotal = price * item.quantity;
    subtotal += itemTotal;
    itemCount += item.quantity;

    return {
      id: item.id,
      variantId: item.variantId,
      quantity: item.quantity,
      productName: item.variant.product.name,
      productSlug: item.variant.product.slug,
      size: item.variant.size,
      color: item.variant.color,
      sku: item.variant.sku,
      price,
      totalPrice: itemTotal,
      stock: item.variant.stock,
      imageUrl:
        item.variant.product.images[0]?.url ||
        "https://images.unsplash.com/photo-1556905055-8f358a7a47b2?auto=format&fit=crop&w=600&q=80",
    };
  });

  const discount = Math.min(appliedDiscount, subtotal);
  const shipping = subtotal >= FREE_SHIPPING_THRESHOLD || subtotal === 0 ? 0 : STANDARD_SHIPPING_FEE;
  const total = Math.max(0, subtotal - discount + shipping);

  const freeShippingShortfall = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  return {
    items,
    subtotal,
    discount,
    shipping,
    total,
    itemCount,
    freeShippingThreshold: FREE_SHIPPING_THRESHOLD,
    freeShippingShortfall,
  };
}

export async function mergeGuestCart(userId: string, guestId: string) {
  const guestCart = await prisma.cart.findUnique({
    where: { guestId },
    include: { items: true },
  });

  if (!guestCart || guestCart.items.length === 0) return;

  const userCart = await getCartOrCreate(userId);
  if (!userCart) return;

  for (const guestItem of guestCart.items) {
    const existing = await prisma.cartItem.findUnique({
      where: {
        cartId_variantId: {
          cartId: userCart.id,
          variantId: guestItem.variantId,
        },
      },
    });

    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: existing.quantity + guestItem.quantity },
      });
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: userCart.id,
          variantId: guestItem.variantId,
          quantity: guestItem.quantity,
        },
      });
    }
  }

  // Clean up guest cart
  await prisma.cartItem.deleteMany({ where: { cartId: guestCart.id } });
  await prisma.cart.delete({ where: { id: guestCart.id } });
}
