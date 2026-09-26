import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

const createProductSchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  sku: z.string().min(2),
  description: z.string().min(10),
  shortDescription: z.string().optional(),
  price: z.number().positive(),
  compareAtPrice: z.number().positive().optional(),
  categoryId: z.string().optional(),
  collectionId: z.string().optional(),
  featured: z.boolean().default(false),
  isNew: z.boolean().default(true),
  isActive: z.boolean().default(true),
  material: z.string().optional(),
  careInstructions: z.string().optional(),
  imageUrl: z.string().optional().or(z.literal("")),
  variants: z
    .array(
      z.object({
        size: z.string(),
        color: z.string(),
        sku: z.string(),
        price: z.number(),
        stock: z.number().int().min(0),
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

  const where: any = {};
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
      return errorResponse("Validation error", 400, validated.error.flatten().fieldErrors);
    }

    const data = validated.data;
    const existing = await prisma.product.findFirst({
      where: { OR: [{ slug: data.slug }, { sku: data.sku }] },
    });

    if (existing) {
      return errorResponse("Product with this slug or SKU already exists", 409);
    }

    const product = await prisma.$transaction(async (tx) => {
      const p = await tx.product.create({
        data: {
          name: data.name,
          slug: data.slug,
          sku: data.sku,
          description: data.description,
          shortDescription: data.shortDescription,
          price: data.price,
          compareAtPrice: data.compareAtPrice,
          categoryId: data.categoryId || null,
          collectionId: data.collectionId || null,
          featured: data.featured,
          isNew: data.isNew,
          isActive: data.isActive,
          material: data.material,
          careInstructions: data.careInstructions,
          images: (data.imageUrl && data.imageUrl.trim())
            ? {
                create: [{ url: data.imageUrl.trim(), alt: data.name, position: 0 }],
              }
            : undefined,
          variants: data.variants
            ? {
                create: data.variants.map((v) => ({
                  size: v.size,
                  color: v.color,
                  sku: v.sku,
                  price: v.price,
                  stock: v.stock,
                })),
              }
            : undefined,
        },
        include: { variants: true, images: true },
      });

      return p;
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "PRODUCT_CREATED",
      "Product",
      product.id,
      { name: product.name, sku: product.sku }
    );

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");

    return successResponse({ product }, 201);
  } catch (err: any) {
    console.error("Create product error:", err);
    return errorResponse("Failed to create product", 500);
  }
}
