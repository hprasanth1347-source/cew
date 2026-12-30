import { NextRequest } from "next/server";
import { revalidatePath } from "next/cache";
import { requirePermission } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { logAdminAction } from "@/server/audit";
import { errorResponse, successResponse } from "@/lib/api-response";
import { sanitizeInput } from "@/lib/security-guard";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requirePermission("products.read");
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
  const admin = await requirePermission("products.update");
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

    const existingProduct = await prisma.product.findUnique({
      where: { id: params.id },
    });

    if (!existingProduct) {
      return errorResponse("Product not found", 404);
    }

    if (price !== undefined) {
      const numPrice = Number(price);
      if (!Number.isFinite(numPrice) || numPrice <= 0) {
        return errorResponse("Product price must be a positive number", 400);
      }
    }

    if (compareAtPrice !== undefined && compareAtPrice !== null && compareAtPrice !== "") {
      const numCompare = Number(compareAtPrice);
      if (!Number.isFinite(numCompare) || numCompare <= 0) {
        return errorResponse("Compare-at price must be a positive number", 400);
      }
    }

    if (Array.isArray(body.variants)) {
      for (const v of body.variants) {
        if (v.price !== undefined) {
          const vPrice = Number(v.price);
          if (!Number.isFinite(vPrice) || vPrice <= 0) {
            return errorResponse("Variant price must be a positive number", 400);
          }
        }
        if (v.stock !== undefined) {
          const vStock = Number(v.stock);
          if (!Number.isInteger(vStock) || vStock < 0) {
            return errorResponse("Variant stock must be a non-negative integer", 400);
          }
        }
      }
    }

    const updated = await prisma.product.update({
      where: { id: params.id },
      data: {
        ...(name ? { name: sanitizeInput(name, 150) } : {}),
        ...(slug ? { slug: slug.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-") } : {}),
        ...(sku ? { sku: sku.trim().toUpperCase() } : {}),
        ...(description ? { description: sanitizeInput(description, 5000) } : {}),
        ...(shortDescription !== undefined ? { shortDescription: shortDescription ? sanitizeInput(shortDescription, 500) : null } : {}),
        ...(price !== undefined ? { price: Number(price) } : {}),
        ...(compareAtPrice !== undefined ? { compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null } : {}),
        ...(categoryId !== undefined ? { categoryId: categoryId || null } : {}),
        ...(collectionId !== undefined ? { collectionId: collectionId || null } : {}),
        ...(featured !== undefined ? { featured: Boolean(featured) } : {}),
        ...(isNew !== undefined ? { isNew: Boolean(isNew) } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(material !== undefined ? { material: material ? sanitizeInput(material, 200) : null } : {}),
        ...(careInstructions !== undefined ? { careInstructions: careInstructions ? sanitizeInput(careInstructions, 500) : null } : {}),
      },
    });

    if (Array.isArray(images)) {
      await prisma.productImage.deleteMany({
        where: { productId: params.id },
      });
      if (images.length > 0) {
        await prisma.productImage.createMany({
          data: images.map((img: string | { url: string; alt?: string }, idx: number) => ({
            productId: params.id,
            url: typeof img === "string" ? img : img.url,
            alt: (typeof img === "object" && img.alt) ? sanitizeInput(img.alt, 150) : updated.name,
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
              ...(v.size ? { size: sanitizeInput(v.size, 10) } : {}),
              ...(v.color ? { color: sanitizeInput(v.color, 30) } : {}),
            },
          });
        } else if (v.size && v.color) {
          const generatedSku = v.sku || `${updated.sku}-${v.size.toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;
          await prisma.productVariant.create({
            data: {
              productId: params.id,
              size: sanitizeInput(v.size, 10),
              color: sanitizeInput(v.color, 30),
              sku: generatedSku,
              price: Number(v.price ?? updated.price),
              stock: Number(v.stock ?? 0),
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

    const { invalidateProductCache } = await import("@/lib/redis");
    await invalidateProductCache(updated.slug, params.id);

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath(`/products/${updated.slug}`);
    revalidatePath("/admin/products");

    const reloaded = await prisma.product.findUnique({
      where: { id: params.id },
      include: { images: { orderBy: { position: "asc" } }, variants: true },
    });

    return successResponse({ product: reloaded || updated });
  } catch (err: unknown) {
    console.error("Product update error:", err);
    return errorResponse("Failed to update product", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requirePermission("products.delete");
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const existing = await prisma.product.findUnique({
      where: { id: params.id },
      include: {
        variants: {
          include: {
            _count: { select: { orderItems: true } },
          },
        },
      },
    });

    if (!existing) return errorResponse("Product not found", 404);

    // Check if any variant has existing customer orders
    const hasOrders = existing.variants.some((v) => v._count.orderItems > 0);

    if (hasOrders) {
      // Soft-deactivate to prevent foreign key constraint violations and preserve order history
      await prisma.product.update({
        where: { id: params.id },
        data: { isActive: false },
      });

      await logAdminAction(
        admin.id,
        admin.email,
        "PRODUCT_DEACTIVATED",
        "Product",
        params.id,
        { name: existing.name, reason: "Deactivated because historical orders reference this product" }
      );

      const { invalidateProductCache } = await import("@/lib/redis");
      await invalidateProductCache(existing.slug, params.id);

      revalidatePath("/");
      revalidatePath("/shop");
      revalidatePath("/admin/products");

      return successResponse({
        deleted: false,
        deactivated: true,
        message: "Product is referenced in customer order history; it has been deactivated rather than deleted to protect audit trails.",
      });
    }

    await prisma.product.delete({
      where: { id: params.id },
    });

    await logAdminAction(
      admin.id,
      admin.email,
      "PRODUCT_DELETED",
      "Product",
      params.id,
      { name: existing.name }
    );

    const { invalidateProductCache } = await import("@/lib/redis");
    await invalidateProductCache(existing.slug, params.id);

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/admin/products");

    return successResponse({ deleted: true });
  } catch (err: unknown) {
    console.error("Product deletion error:", err);
    return errorResponse("Failed to delete product", 500);
  }
}
