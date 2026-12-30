import { NextRequest } from "next/server";
import { z } from "zod";
import { requirePermission } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";
import { sanitizeInput } from "@/lib/security-guard";

const urlOrPathOrEmpty = z
  .string()
  .refine(
    (val) =>
      !val ||
      val.startsWith("http://") ||
      val.startsWith("https://") ||
      val.startsWith("/") ||
      val.startsWith("data:image/"),
    { message: "Image must be a valid URL or path" }
  )
  .optional()
  .nullable();

const collectionSchema = z.object({
  name: z.string().min(2).max(80),
  slug: z.string().min(2).max(80),
  description: z.string().max(1000).optional().nullable(),
  image: urlOrPathOrEmpty,
});

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requirePermission("products.read");
  if (!admin) return errorResponse("Forbidden", 403);

  const collections = await prisma.collection.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });

  return successResponse({ collections });
}

export async function POST(req: NextRequest) {
  const admin = await requirePermission("products.create");
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = collectionSchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Validation failed", 400, validated.error.flatten().fieldErrors);
    }

    const name = sanitizeInput(validated.data.name, 80);
    const slug = validated.data.slug
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, "-")
      .replace(/(^-|-$)+/g, "");

    const existing = await prisma.collection.findFirst({
      where: { OR: [{ slug }, { name }] },
    });
    if (existing) {
      return errorResponse("A collection with this name or slug already exists", 409);
    }

    const collection = await prisma.collection.create({
      data: {
        name,
        slug,
        description: validated.data.description
          ? sanitizeInput(validated.data.description, 1000)
          : null,
        image: validated.data.image || null,
      },
      include: { _count: { select: { products: true } } },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "COLLECTION_CREATED",
      "Collection",
      collection.id,
      { name: collection.name, slug: collection.slug }
    );

    const { invalidateCollectionCache } = await import("@/lib/redis");
    await invalidateCollectionCache();

    return successResponse({ collection }, 201);
  } catch (err: unknown) {
    console.error("Create collection error:", err);
    return errorResponse("Failed to create collection", 500);
  }
}

export async function PUT(req: NextRequest) {
  const admin = await requirePermission("products.update");
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const { id, ...rest } = body;
    if (!id || typeof id !== "string") {
      return errorResponse("Collection ID is required", 400);
    }

    const validated = collectionSchema.partial().safeParse(rest);
    if (!validated.success) {
      return errorResponse("Validation failed", 400, validated.error.flatten().fieldErrors);
    }

    const existing = await prisma.collection.findUnique({ where: { id } });
    if (!existing) return errorResponse("Collection not found", 404);

    const nextName = validated.data.name ? sanitizeInput(validated.data.name, 80) : undefined;
    const nextSlug = validated.data.slug
      ? validated.data.slug
          .trim()
          .toLowerCase()
          .replace(/[^a-z0-9-]+/g, "-")
          .replace(/(^-|-$)+/g, "")
      : undefined;

    if (nextSlug && nextSlug !== existing.slug) {
      const slugClash = await prisma.collection.findUnique({ where: { slug: nextSlug } });
      if (slugClash) return errorResponse("Collection slug already taken", 409);
    }

    const collection = await prisma.collection.update({
      where: { id },
      data: {
        ...(nextName ? { name: nextName } : {}),
        ...(nextSlug ? { slug: nextSlug } : {}),
        ...(validated.data.description !== undefined
          ? {
              description: validated.data.description
                ? sanitizeInput(validated.data.description, 1000)
                : null,
            }
          : {}),
        ...(validated.data.image !== undefined ? { image: validated.data.image || null } : {}),
      },
      include: { _count: { select: { products: true } } },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "COLLECTION_UPDATED",
      "Collection",
      collection.id,
      { name: collection.name, slug: collection.slug }
    );

    const { invalidateCollectionCache } = await import("@/lib/redis");
    await invalidateCollectionCache();

    return successResponse({ collection });
  } catch (err: unknown) {
    console.error("Update collection error:", err);
    return errorResponse("Failed to update collection", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requirePermission("products.delete");
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return errorResponse("Collection ID required", 400);

  try {
    const existing = await prisma.collection.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });
    if (!existing) return errorResponse("Collection not found", 404);

    if (existing._count.products > 0) {
      await prisma.product.updateMany({
        where: { collectionId: id },
        data: { collectionId: null },
      });
    }

    await prisma.collection.delete({ where: { id } });

    await logAdminAction(
      admin.id,
      admin.email,
      "COLLECTION_DELETED",
      "Collection",
      id,
      { name: existing.name, unlinkedProducts: existing._count.products }
    );

    const { invalidateCollectionCache } = await import("@/lib/redis");
    await invalidateCollectionCache();

    return successResponse({
      deleted: true,
      message: `Collection "${existing.name}" deleted (${existing._count.products} product(s) unassigned).`,
    });
  } catch (err: unknown) {
    console.error("Delete collection error:", err);
    return errorResponse("Failed to delete collection", 500);
  }
}
