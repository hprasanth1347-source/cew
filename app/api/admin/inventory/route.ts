import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

const adjustStockSchema = z.object({
  variantId: z.string().min(1),
  newStock: z.number().int().min(0),
  reason: z.string().default("MANUAL_ADJUSTMENT"),
});

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const lowStockOnly = searchParams.get("lowStock") === "true";

  const variants = await prisma.productVariant.findMany({
    where: lowStockOnly ? { stock: { lte: 10 } } : {},
    include: {
      product: { select: { id: true, name: true, slug: true, images: { take: 1 } } },
    },
    orderBy: { stock: "asc" },
  });

  return successResponse({ variants });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = adjustStockSchema.safeParse(body);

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

    revalidatePath("/");
    revalidatePath("/shop");
    if (variant.product?.slug) {
      revalidatePath(`/products/${variant.product.slug}`);
    }
    revalidatePath("/admin/inventory");
    revalidatePath("/admin/products");

    return successResponse({ variant: updated });
  } catch (err: any) {
    return errorResponse("Failed to update inventory", 500);
  }
}
