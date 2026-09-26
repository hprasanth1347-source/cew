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
    return successResponse({ category }, 201);
  } catch (err: any) {
    return errorResponse("Failed to create category", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");
  if (!id) return errorResponse("Category ID required", 400);

  // Check if any product is using it
  const productCount = await prisma.product.count({ where: { categoryId: id } });
  if (productCount > 0) {
    return errorResponse(`Cannot delete category with ${productCount} active products. Reassign them first.`, 400);
  }

  await prisma.category.delete({ where: { id } });
  await logAdminAction(admin.id, admin.email, "CATEGORY_DELETED", "Category", id);

  return successResponse({ deleted: true });
}
