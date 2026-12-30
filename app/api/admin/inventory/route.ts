import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

const singleAdjustSchema = z.object({
  variantId: z.string().min(1),
  newStock: z.number().int().min(0),
  reason: z.string().default("MANUAL_ADJUSTMENT"),
});

const bulkAdjustSchema = z.object({
  items: z.array(
    z.object({
      variantId: z.string().min(1),
      newStock: z.number().int().min(0),
      reason: z.string().default("BULK_RESTOCK"),
    })
  ).min(1),
});

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const lowStockOnly = searchParams.get("lowStock") === "true";

  // Fetch all variants (or low stock)
  const variants = await prisma.productVariant.findMany({
    where: lowStockOnly ? { stock: { lte: 10 } } : {},
    include: {
      product: {
        select: {
          id: true,
          name: true,
          slug: true,
          category: { select: { id: true, name: true } },
          images: { take: 1, select: { url: true, alt: true } },
        },
      },
    },
    orderBy: { stock: "asc" },
  });

  // Calculate comprehensive inventory analytics
  let totalUnits = 0;
  let totalValuation = 0;
  let lowStockCount = 0;
  let outOfStockCount = 0;
  let healthyStockCount = 0;
  const sizeMap: Record<string, number> = {};

  variants.forEach((v) => {
    totalUnits += v.stock;
    totalValuation += v.stock * v.price;
    if (v.stock === 0) {
      outOfStockCount++;
    } else if (v.stock <= 10) {
      lowStockCount++;
    } else {
      healthyStockCount++;
    }
    const sz = v.size || "Unknown";
    sizeMap[sz] = (sizeMap[sz] || 0) + v.stock;
  });

  // Fetch recent inventory audit transactions
  const transactions = await prisma.inventoryTransaction.findMany({
    take: 30,
    orderBy: { createdAt: "desc" },
    include: {
      variant: {
        select: {
          id: true,
          sku: true,
          size: true,
          color: true,
          product: { select: { name: true, slug: true } },
        },
      },
    },
  });

  return successResponse({
    variants,
    transactions,
    analytics: {
      totalVariants: variants.length,
      totalUnits,
      totalValuation,
      lowStockCount,
      outOfStockCount,
      healthyStockCount,
      sizeMap,
    },
  });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();

    // Check if bulk update
    if (Array.isArray(body?.items)) {
      const bulkValid = bulkAdjustSchema.safeParse(body);
      if (!bulkValid.success) {
        return errorResponse("Invalid bulk update payload", 400);
      }

      const { items } = bulkValid.data;
      const updatedVariants = await prisma.$transaction(async (tx) => {
        const results = [];
        for (const item of items) {
          const current = await tx.productVariant.findUnique({
            where: { id: item.variantId },
            include: { product: true },
          });
          if (current) {
            const change = item.newStock - current.stock;
            const updated = await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stock: item.newStock },
            });
            await tx.inventoryTransaction.create({
              data: {
                variantId: item.variantId,
                change,
                reason: item.reason,
                previousStock: current.stock,
                newStock: item.newStock,
              },
            });
            results.push(updated);
          }
        }
        return results;
      });

      await logAdminAction(
        admin.id,
        admin.email,
        "BULK_INVENTORY_ADJUSTED",
        "Inventory",
        "bulk",
        { updatedCount: updatedVariants.length }
      );

      const { invalidateProductCache } = await import("@/lib/redis");
      await invalidateProductCache();

      revalidatePath("/");
      revalidatePath("/shop");
      revalidatePath("/admin/inventory");
      revalidatePath("/admin/products");

      return successResponse({ count: updatedVariants.length, variants: updatedVariants });
    }

    // Otherwise single update
    const validated = singleAdjustSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Invalid stock adjustment payload", 400);
    }

    const { variantId, newStock, reason } = validated.data;

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: true },
    });

    if (!variant) return errorResponse("Variant not found", 404);

    const change = newStock - variant.stock;

    const updated = await prisma.$transaction(async (tx) => {
      const v = await tx.productVariant.update({
        where: { id: variantId },
        data: { stock: newStock },
      });

      await tx.inventoryTransaction.create({
        data: {
          variantId,
          change,
          reason,
          previousStock: variant.stock,
          newStock,
        },
      });

      return v;
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "INVENTORY_ADJUSTED",
      "Inventory",
      variantId,
      {
        product: variant.product.name,
        size: variant.size,
        color: variant.color,
        previousStock: variant.stock,
        newStock,
      }
    );

    const { invalidateProductCache } = await import("@/lib/redis");
    await invalidateProductCache(variant.product?.slug);

    revalidatePath("/");
    revalidatePath("/shop");
    if (variant.product?.slug) {
      revalidatePath(`/products/${variant.product.slug}`);
    }
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");

    return successResponse({ variant: updated });
  } catch {
    return errorResponse("Failed to update inventory", 500);
  }
}

