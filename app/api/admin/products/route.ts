import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createProductSchema = z.object({
  name: z.string().min(1, "Product title is required"),
  slug: z.string().min(1, "URL slug is required"),
  sku: z.string().min(1, "Base SKU is required"),
  description: z.string().min(1, "Description is required"),
  shortDescription: z.string().optional().nullable(),
  price: z.coerce.number().positive("Price must be a positive number"),
  compareAtPrice: z.coerce.number().positive().optional().nullable(),
  categoryId: z.string().optional().nullable(),
  collectionId: z.string().optional().nullable(),
  featured: z.boolean().default(false),
  isNew: z.boolean().default(true),
  isActive: z.boolean().default(true),
  material: z.string().optional().nullable(),
  careInstructions: z.string().optional().nullable(),
  imageUrl: z.string().optional().nullable(),
  images: z.array(z.object({ url: z.string(), alt: z.string().optional() })).optional(),
  variants: z
    .array(
      z.object({
        size: z.string().min(1, "Size is required"),
        color: z.string().optional().default("Standard"),
        sku: z.string().optional(),
        price: z.coerce.number().positive("Variant price must be greater than zero").optional(),
        stock: z.coerce.number().int().min(0).default(0),
      })
    )
    .optional(),
});

export async function GET(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search") || undefined;
  const categoryId = searchParams.get("categoryId") || undefined;

  const where: Prisma.ProductWhereInput = {};
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { sku: { contains: search } },
      { slug: { contains: search } },
    ];
  }
  if (categoryId) where.categoryId = categoryId;

  const products = await prisma.product.findMany({
    where,
    include: {
      category: true,
      collection: true,
      images: { orderBy: { position: "asc" } },
      variants: true,
      _count: { select: { reviews: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return successResponse({ products });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = createProductSchema.safeParse(body);

    if (!validated.success) {
      const fieldErrors = validated.error.flatten().fieldErrors;
      const firstErrorMessage = Object.entries(fieldErrors)
        .map(([k, v]) => `${k}: ${v?.[0]}`)
        .join("; ");
      return errorResponse(firstErrorMessage || "Validation error", 400, fieldErrors);
    }

    const data = validated.data;

    // Ensure unique slug
    let finalSlug = data.slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)+/g, "");
    const existingSlug = await prisma.product.findUnique({ where: { slug: finalSlug } });
    if (existingSlug) {
      finalSlug = `${finalSlug}-${Math.floor(100 + Math.random() * 900)}`;
    }

    // Ensure unique base SKU
    let finalSku = data.sku.trim().toUpperCase();
    const existingSku = await prisma.product.findUnique({ where: { sku: finalSku } });
    if (existingSku) {
      finalSku = `${finalSku}-${Math.floor(100 + Math.random() * 900)}`;
    }

    // Verify valid categoryId if passed
    let cleanCategoryId: string | null = null;
    if (data.categoryId && data.categoryId.trim() !== "") {
      const catExists = await prisma.category.findUnique({ where: { id: data.categoryId } });
      if (catExists) cleanCategoryId = data.categoryId;
    }

    // Verify valid collectionId if passed
    let cleanCollectionId: string | null = null;
    if (data.collectionId && data.collectionId.trim() !== "") {
      const colExists = await prisma.collection.findUnique({ where: { id: data.collectionId } });
      if (colExists) cleanCollectionId = data.collectionId;
    }

    // Build images array
    const imageRecords: Array<{ url: string; alt: string; position: number }> = [];
    if (Array.isArray(data.images) && data.images.length > 0) {
      data.images.forEach((img, idx) => {
        if (img.url && img.url.trim()) {
          imageRecords.push({
            url: img.url.trim(),
            alt: img.alt?.trim() || data.name,
            position: idx,
          });
        }
      });
    } else if (data.imageUrl && data.imageUrl.trim()) {
      imageRecords.push({
        url: data.imageUrl.trim(),
        alt: data.name,
        position: 0,
      });
    }

    // Build variants with unique SKUs
    const rawVariants = data.variants && data.variants.length > 0
      ? data.variants
      : [
          { size: "S", color: "Standard", price: data.price, stock: 10 },
          { size: "M", color: "Standard", price: data.price, stock: 15 },
          { size: "L", color: "Standard", price: data.price, stock: 15 },
          { size: "XL", color: "Standard", price: data.price, stock: 10 },
        ];

    const variantRecords: Array<{ size: string; color: string; sku: string; price: number; stock: number }> = [];
    for (const v of rawVariants) {
      const baseVariantSku = (v.sku && v.sku.trim()) || `${finalSku}-${v.size.toUpperCase().replace(/\s+/g, "")}`;
      // Check for SKU clash in ProductVariant
      const clash = await prisma.productVariant.findUnique({ where: { sku: baseVariantSku } });
      const safeVariantSku = clash ? `${baseVariantSku}-${Math.floor(100 + Math.random() * 900)}` : baseVariantSku;

      variantRecords.push({
        size: v.size.trim(),
        color: (v.color && v.color.trim()) || "Standard",
        sku: safeVariantSku,
        price: v.price ?? data.price,
        stock: Math.max(0, Number(v.stock) || 0),
      });
    }

    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          name: data.name.trim(),
          slug: finalSlug,
          sku: finalSku,
          description: data.description.trim(),
          shortDescription: data.shortDescription?.trim() || null,
          price: data.price,
          compareAtPrice: data.compareAtPrice || null,
          categoryId: cleanCategoryId,
          collectionId: cleanCollectionId,
          featured: Boolean(data.featured),
          isNew: Boolean(data.isNew),
          isActive: Boolean(data.isActive),
          material: data.material?.trim() || "100% Combed Cotton / Heavy French Terry",
          careInstructions: data.careInstructions?.trim() || "Machine wash cold inside out with like colors.",
          images: imageRecords.length > 0 ? { create: imageRecords } : undefined,
          variants: { create: variantRecords },
        },
        include: { variants: true, images: true, category: true },
      });

      return p;
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "PRODUCT_CREATED",
      "Product",
      product.id,
      { name: product.name, sku: product.sku, variantsCount: product.variants.length }
    );

    // Invalidate Redis/memory catalog cache
    const { invalidateProductCache } = await import("@/lib/redis");
    await invalidateProductCache(product.slug, product.id);

    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");

    return successResponse({ product }, 201);
  } catch (err: unknown) {
    console.error("Create product error:", err);
    const prismaErr = err as { code?: string; meta?: { target?: string[] | string }; message?: string };
    if (prismaErr?.code === "P2002") {
      const target = Array.isArray(prismaErr.meta?.target)
        ? prismaErr.meta.target.join(", ")
        : prismaErr.meta?.target || "field";
      return errorResponse(`A product or variant with this ${target} already exists.`, 409);
    }
    return errorResponse(err instanceof Error ? err.message : "Failed to create product", 500);
  }
}
