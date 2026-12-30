import { prisma } from "@/lib/prisma";
import { calculateShippingFee } from "@/lib/shipping-constants";
import { getStoreShippingConfig } from "@/server/shipping-config";

export interface CreateOrderParams {
  userId?: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  addressId?: string;
  shippingAddress: Record<string, unknown> | string;
  items: Array<{
    variantId: string;
    quantity: number;
  }>;
  couponCode?: string;
  idempotencyKey?: string;
  notes?: string;
  gateway?: "RAZORPAY" | "COD";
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

  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("Order must contain at least one item.");
  }

  // Consolidate duplicate variantIds and validate integer quantities server-side
  const consolidatedQuantities = new Map<string, number>();
  for (const item of items) {
    if (!item.variantId || !Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new Error("Invalid item quantity or variant identifier.");
    }
    consolidatedQuantities.set(
      item.variantId,
      (consolidatedQuantities.get(item.variantId) || 0) + item.quantity
    );
  }
  const normalizedItems = Array.from(consolidatedQuantities.entries()).map(
    ([variantId, quantity]) => ({ variantId, quantity })
  );

  // 1. Idempotency Check
  if (idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      include: { items: true, payments: true },
    });
    if (existing) {
      if (existing.userId && userId && existing.userId !== userId) {
        throw new Error("Idempotency key conflict.");
      }
      return { order: existing, isDuplicate: true };
    }
  }

  const shippingConfig = await getStoreShippingConfig();

  // 2. Fetch and Verify all variants inside transaction (authoritative DB prices only)
  return await prisma.$transaction(async (tx) => {
    let subtotal = 0;
    const orderItemsData: Array<{
      variantId: string;
      productName: string;
      variantInfo: string;
      unitPrice: number;
      quantity: number;
      totalPrice: number;
    }> = [];

    for (const item of normalizedItems) {
      const variant = await tx.productVariant.findUnique({
        where: { id: item.variantId },
        include: { product: true },
      });

      if (!variant || !variant.product.isActive || variant.product.deletedAt) {
        throw new Error(`Product variant is unavailable: ${item.variantId}`);
      }

      if (!Number.isFinite(variant.price) || variant.price <= 0) {
        throw new Error(`Invalid server price configured for ${variant.product.name}`);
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

      // Atomic inventory deduction with race-condition guard
      const updateResult = await tx.productVariant.updateMany({
        where: {
          id: variant.id,
          stock: { gte: item.quantity },
        },
        data: {
          stock: { decrement: item.quantity },
        },
      });

      if (updateResult.count === 0) {
        throw new Error(
          `Inventory conflict: stock for ${variant.product.name} (${variant.size} / ${variant.color}) was just reserved by another checkout.`
        );
      }

      const updatedStock = variant.stock - item.quantity;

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

    // 3. Authoritative server-side coupon validation & discount calculation
    let discount = 0;
    let validCouponId: string | null = null;

    if (couponCode && couponCode.trim()) {
      const normalizedCode = couponCode.trim().toUpperCase();
      const coupon = await tx.coupon.findUnique({
        where: { code: normalizedCode },
      });

      if (!coupon || !coupon.isActive) {
        throw new Error("Invalid or inactive coupon code.");
      }

      if (coupon.expiresAt && new Date() > coupon.expiresAt) {
        throw new Error("This coupon has expired.");
      }

      if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) {
        throw new Error("Coupon usage limit has been reached.");
      }

      if (coupon.minOrderAmount && subtotal < coupon.minOrderAmount) {
        throw new Error(
          `Minimum order of ₹${coupon.minOrderAmount.toLocaleString("en-IN")} required for this coupon.`
        );
      }

      if (userId && coupon.perUserLimit) {
        const userUsages = await tx.couponUsage.count({
          where: { couponId: coupon.id, userId },
        });
        if (userUsages >= coupon.perUserLimit) {
          throw new Error("You have already used this coupon maximum times.");
        }
      }

      if (coupon.type === "PERCENTAGE") {
        discount = (subtotal * coupon.value) / 100;
        if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
          discount = coupon.maxDiscountAmount;
        }
      } else {
        discount = Math.min(coupon.value, subtotal);
      }

      discount = Math.min(Math.max(0, Math.round(discount)), subtotal);
      validCouponId = coupon.id;

      // Atomic coupon usage increment with race-condition guard
      const couponUpdated = await tx.coupon.updateMany({
        where: {
          id: validCouponId,
          isActive: true,
          ...(coupon.usageLimit ? { usedCount: { lt: coupon.usageLimit } } : {}),
        },
        data: { usedCount: { increment: 1 } },
      });

      if (couponUpdated.count === 0) {
        throw new Error("Coupon usage limit has been reached.");
      }
    }

    const shipping = calculateShippingFee(subtotal, shippingConfig);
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
              status: "PENDING",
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
    }

    return { order, isDuplicate: false };
  });
}
