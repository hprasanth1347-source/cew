import { prisma } from "@/lib/prisma";

export interface CreateOrderParams {
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressId?: string;
  shippingAddress: any;
  items: Array<{
    variantId: string;
    quantity: number;
  }>;
  couponCode?: string;
  idempotencyKey?: string;
  notes?: string;
  gateway?: "RAZORPAY" | "COD" | "DEMO";
}

export async function generateOrderNumber(): Promise<string> {
  const currentYear = new Date().getFullYear();
  const count = await prisma.order.count();
  const sequence = String(count + 1).padStart(6, "0");
  return `SID-${currentYear}-${sequence}`;
}

export async function createOrder(params: CreateOrderParams) {
  const {
    userId,
    customerName,
    customerEmail,
    customerPhone,
    addressId,
    shippingAddress,
    items,
    couponCode,
    idempotencyKey,
    notes,
    gateway = "RAZORPAY",
  } = params;

  // 1. Idempotency Check
  if (idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      include: { items: true, payments: true },
    });
    if (existing) {
      return { order: existing, isDuplicate: true };
    }
  }

  // 2. Fetch and Verify all variants inside transaction
  return await prisma.$transaction(async (tx) => {
    let subtotal = 0;
    const orderItemsData: any[] = [];

    for (const item of items) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        include: { product: true },
      });

      if (!variant) {
        throw new Error(`Variant not found: ${item.variantId}`);
      }

      if (variant.stock < item.quantity) {
        throw new Error(
          `Insufficient stock for ${variant.product.name} (${variant.size} / ${variant.color}). Available: ${variant.stock}`
        );
      }

      const itemTotal = variant.price * item.quantity;
      subtotal += itemTotal;

      orderItemsData.push({
        variantId: variant.id,
        productName: variant.product.name,
        variantInfo: `Size: ${variant.size} / Color: ${variant.color}`,
        unitPrice: variant.price,
        quantity: item.quantity,
        totalPrice: itemTotal,
      });

      // Atomic inventory deduction
      const updatedStock = variant.stock - item.quantity;
      await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: updatedStock },
      });

      // Record inventory transaction
      await tx.inventoryTransaction.create({
        data: {
          variantId: variant.id,
          change: -item.quantity,
          reason: "ORDER_PLACED",
          previousStock: variant.stock,
          newStock: updatedStock,
        },
      });
    }

    // 3. Coupon validation server-side
    let discount = 0;
    let validCouponId: string | null = null;

    if (couponCode) {
      const coupon = await tx.coupon.findUnique({
        where: { code: couponCode.trim().toUpperCase() },
      });

      if (coupon && coupon.isActive) {
        if (!coupon.expiresAt || new Date() <= coupon.expiresAt) {
          if (!coupon.minOrderAmount || subtotal >= coupon.minOrderAmount) {
            if (coupon.type === "PERCENTAGE") {
              discount = (subtotal * coupon.value) / 100;
              if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
                discount = coupon.maxDiscountAmount;
              }
            } else {
              discount = Math.min(coupon.value, subtotal);
            }
            validCouponId = coupon.id;
          }
        }
      }
    }

    const shipping = subtotal >= 1499 || subtotal === 0 ? 0 : 99;
    const total = Math.max(0, subtotal - discount + shipping);
    const orderNumber = await generateOrderNumber();

    // 4. Create Order
    const order = await tx.order.create({
      data: {
        orderNumber,
        userId,
        customerName,
        customerEmail,
        customerPhone,
        addressId,
        shippingAddress: typeof shippingAddress === "string" ? shippingAddress : JSON.stringify(shippingAddress),
        subtotal,
        discount,
        shipping,
        total,
        status: gateway === "COD" ? "CONFIRMED" : "PLACED",
        idempotencyKey,
        notes,
        items: {
          create: orderItemsData,
        },
        payments: {
          create: [
            {
              gateway,
              amount: total,
              currency: "INR",
              status: gateway === "COD" ? "PENDING" : "PENDING",
            },
          ],
        },
      },
      include: {
        items: true,
        payments: true,
      },
    });

    // 5. Record Coupon Usage
    if (validCouponId) {
      await tx.couponUsage.create({
        data: {
          couponId: validCouponId,
          orderId: order.id,
          userId,
        },
      });

      await tx.coupon.update({
        where: { id: validCouponId },
        data: { usedCount: { increment: 1 } },
      });
    }

    return { order, isDuplicate: false };
  });
}
