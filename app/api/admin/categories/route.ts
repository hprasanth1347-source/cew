import { NextRequest } from "next/server";
import { z } from "zod";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

const categorySchema = z.object({
  name: z.string().min(2),
  slug: z.string().min(2),
  description: z.string().optional(),
  image: z.string().optional(),
});

export const dynamic = "force-dynamic";

export async function GET() {
  const categories = await prisma.category.findMany({
    include: { _count: { select: { products: true } } },
    orderBy: { name: "asc" },
  });
  return successResponse({ categories });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const validated = categorySchema.safeParse(body);
    if (!validated.success) {
      return errorResponse("Validation failed", 400, validated.error.flatten().fieldErrors);
    }

    const { name, slug, description, image } = validated.data;
    const existing = await prisma.category.findUnique({ where: { slug } });
    if (existing) return errorResponse("Category slug already exists", 409);

    const category = await prisma.category.create({
      data: { name, slug, description, image },
    });

    await logAdminAction(admin.id, admin.email, "CATEGORY_CREATED", "Category", category.id, { name, slug });
    const { invalidateCategoryCache } = await import("@/lib/redis");
    await invalidateCategoryCache();
    return successResponse({ category }, 201);
  } catch {
    return errorResponse("Failed to create category", 500);
  }
}

export async function PUT(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const { id, name, slug, description, image } = body;

    if (!id) return errorResponse("Category ID is required", 400);

    const existing = await prisma.category.findUnique({ where: { id } });
    if (!existing) return errorResponse("Category not found", 404);

    if (slug && slug !== existing.slug) {
      const slugClash = await prisma.category.findUnique({ where: { slug } });
      if (slugClash) return errorResponse("Category slug already taken", 409);
    }

    const category = await prisma.category.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(slug ? { slug } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(image !== undefined ? { image } : {}),
      },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "CATEGORY_UPDATED",
      "Category",
      category.id,
      { name: category.name, slug: category.slug }
    );

    const { invalidateCategoryCache } = await import("@/lib/redis");
    await invalidateCategoryCache();

    return successResponse({ category });
  } catch {
    return errorResponse("Failed to update category", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return errorResponse("Category ID required", 400);

  try {
    const category = await prisma.category.findUnique({
      where: { id },
      include: { _count: { select: { products: true } } },
    });

    if (!category) return errorResponse("Category not found", 404);

    // Safely unassign all products from this category so they are preserved
    if (category._count.products > 0) {
      await prisma.product.updateMany({
        where: { categoryId: id },
        data: { categoryId: null },
      });
    }

    await prisma.category.delete({ where: { id } });
    await logAdminAction(
      admin.id,
      admin.email,
      "CATEGORY_DELETED",
      "Category",
      id,
      { name: category.name, unlinkedProducts: category._count.products }
    );

    const { invalidateCategoryCache } = await import("@/lib/redis");
    await invalidateCategoryCache();

    return successResponse({
      deleted: true,
      message: `Category "${category.name}" removed successfully. (${category._count.products} products unassigned)`,
    });
  } catch (err: unknown) {
    console.error("Delete category error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to delete category", 500);
  }
}
