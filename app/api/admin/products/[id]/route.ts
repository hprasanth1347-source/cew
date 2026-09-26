import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: {
      category: true,
      collection: true,
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { sku: "asc" } },
      reviews: true,
    },
  });

  if (!product) return errorResponse("Product not found", 404);
  return successResponse({ product });
}

export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const body = await req.json();
    const {
      name,
      slug,
      sku,
      description,
      shortDescription,
      price,
      compareAtPrice,
      categoryId,
      collectionId,
      featured,
      isNew,
      isActive,
      material,
      careInstructions,
      images,
    } = body;

    const updated = await prisma.product.update({
      where: { id: params.id },
      data: {
        ...(name ? { name } : {}),
        ...(slug ? { slug } : {}),
        ...(sku ? { sku } : {}),
        ...(description ? { description } : {}),
        ...(shortDescription !== undefined ? { shortDescription } : {}),
        ...(price !== undefined ? { price: Number(price) } : {}),
        ...(compareAtPrice !== undefined ? { compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null } : {}),
        ...(categoryId !== undefined ? { categoryId: categoryId || null } : {}),
        ...(collectionId !== undefined ? { collectionId: collectionId || null } : {}),
        ...(featured !== undefined ? { featured: Boolean(featured) } : {}),
        ...(isNew !== undefined ? { isNew: Boolean(isNew) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(material !== undefined ? { material } : {}),
        ...(careInstructions !== undefined ? { careInstructions } : {}),
      },
    });

    if (Array.isArray(images)) {
      await prisma.productImage.deleteMany({
        where: { productId: params.id },
      });
      if (images.length > 0) {
        await prisma.productImage.createMany({
          data: images.map((img: any, idx: number) => ({
            productId: params.id,
            url: typeof img === "string" ? img : img.url,
            alt: (typeof img === "object" && img.alt) ? img.alt : updated.name,
            position: idx,
          })),
        });
      }
    }

    if (Array.isArray(body.variants)) {
      for (const v of body.variants) {
        if (v.id) {
          await prisma.productVariant.update({
            where: { id: v.id },
            data: {
              ...(v.stock !== undefined ? { stock: Number(v.stock) } : {}),
              ...(v.price !== undefined ? { price: Number(v.price) } : {}),
              ...(v.size ? { size: v.size } : {}),
              ...(v.color ? { color: v.color } : {}),
            },
          });
        }
      }
    }

    await logAdminAction(
      admin.id,
      admin.email,
      "PRODUCT_UPDATED",
      "Product",
      params.id,
      { name: updated.name }
    );

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath(`/products/${updated.slug}`);
    revalidatePath("/admin/products");

    const reloaded = await prisma.product.findUnique({
      where: { id: params.id },
      include: { images: { orderBy: { position: "asc" } }, variants: true },
    });

    return successResponse({ product: reloaded || updated });
  } catch (err: any) {
    return errorResponse("Failed to update product", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const product = await prisma.product.delete({
      where: { id: params.id },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "PRODUCT_DELETED",
      "Product",
      params.id,
      { name: product.name }
    );

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");

    return successResponse({ deleted: true });
  } catch (err: any) {
    return errorResponse("Failed to delete product", 500);
  }
}
