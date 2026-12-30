import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/server/admin-guard";
import { imageStorage } from "@/lib/storage/image-storage-service";
import { ImageValidator } from "@/lib/storage/image-validator";
import { errorResponse, successResponse } from "@/lib/api-response";
import { recordAuditLog } from "@/server/audit";

export const dynamic = "force-dynamic";

/**
 * PATCH /api/admin/products/:id/images/:imageId
 * Updates metadata (altText, sortOrder, isPrimary, variantId)
 */
export async function PATCH(
  req: NextRequest,
  { params }: { params: { id: string; imageId: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Unauthorized", 401);

  try {
    const { id: productId, imageId } = params;
    const body = await req.json();
    const { altText, sortOrder, isPrimary, variantId } = body;

    const existingImage = await prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!existingImage) {
      return errorResponse("Image not found", 404);
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (isPrimary) {
        await tx.productImage.updateMany({
          where: { productId, isPrimary: true },
          data: { isPrimary: false },
        });
      }

      return tx.productImage.update({
        where: { id: imageId },
        data: {
          altText: altText !== undefined ? altText : undefined,
          alt: altText !== undefined ? altText : undefined,
          sortOrder: typeof sortOrder === "number" ? sortOrder : undefined,
          position: typeof sortOrder === "number" ? sortOrder : undefined,
          isPrimary: typeof isPrimary === "boolean" ? isPrimary : undefined,
          variantId: variantId !== undefined ? variantId : undefined,
        },
      });
    });

    await recordAuditLog({
      adminId: admin.id,
      adminEmail: admin.email,
      action: "PRODUCT_IMAGE_UPDATED",
      resource: "ProductImage",
      resourceId: imageId,
      details: { productId, changes: body },
    });

    return successResponse({ image: updated });
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Failed to update image", 500);
  }
}

/**
 * DELETE /api/admin/products/:id/images/:imageId
 * Deletes cloud storage object and removes database record
 */
export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string; imageId: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Unauthorized", 401);

  try {
    const { id: productId, imageId } = params;

    const image = await prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!image) {
      return errorResponse("Image not found", 404);
    }

    // 1. Delete cloud storage object
    if (image.storageKey) {
      try {
        await imageStorage.deleteImage(image.storageKey, image.publicId || undefined);
      } catch (cloudErr) {
        console.error("Cloud storage deletion warning:", cloudErr);
      }
    }

    // 2. Remove database record
    await prisma.productImage.delete({
      where: { id: imageId },
    });

    // 3. If deleted image was primary, set next available image as primary
    if (image.isPrimary) {
      const nextImage = await prisma.productImage.findFirst({
        where: { productId },
        orderBy: { sortOrder: "asc" },
      });
      if (nextImage) {
        await prisma.productImage.update({
          where: { id: nextImage.id },
          data: { isPrimary: true },
        });
      }
    }

    await recordAuditLog({
      adminId: admin.id,
      adminEmail: admin.email,
      action: "PRODUCT_IMAGE_DELETED",
      resource: "ProductImage",
      resourceId: imageId,
      details: { productId, storageKey: image.storageKey },
    });

    return successResponse({ message: "Image successfully deleted", deletedId: imageId });
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Failed to delete image", 500);
  }
}

/**
 * PUT /api/admin/products/:id/images/:imageId
 * Replaces an existing image: validates new image, uploads, updates DB,
 * and deletes old cloud object ONLY AFTER new image is registered.
 */
export async function PUT(
  req: NextRequest,
  { params }: { params: { id: string; imageId: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Unauthorized", 401);

  try {
    const { id: productId, imageId } = params;

    const existingImage = await prisma.productImage.findFirst({
      where: { id: imageId, productId },
    });

    if (!existingImage) {
      return errorResponse("Image not found", 404);
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;
    const altText = (formData.get("altText") as string | null) || existingImage.altText;

    if (!file || typeof file.arrayBuffer !== "function") {
      return errorResponse("No replacement file provided", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());

    // Validate new image
    const validation = ImageValidator.validate(buffer, file.name, file.type, productId);
    if (!validation.valid) {
      return errorResponse(validation.error, 400);
    }

    // Upload new image first
    const uploadResult = await imageStorage.uploadImage(
      buffer,
      file.name,
      validation.mimeType,
      { productId, altText: altText || undefined }
    );

    // Update DB record
    const updated = await prisma.productImage.update({
      where: { id: imageId },
      data: {
        imageUrl: uploadResult.imageUrl,
        storageKey: uploadResult.storageKey,
        publicId: uploadResult.publicId || null,
        altText: altText || undefined,
        url: uploadResult.imageUrl,
        alt: altText || "",
        width: uploadResult.width || null,
        height: uploadResult.height || null,
        fileSize: uploadResult.fileSize,
        mimeType: uploadResult.mimeType,
      },
    });

    // Delete old cloud object ONLY after successful update
    if (existingImage.storageKey && existingImage.storageKey !== uploadResult.storageKey) {
      try {
        await imageStorage.deleteImage(
          existingImage.storageKey,
          existingImage.publicId || undefined
        );
      } catch (delErr) {
        console.warn("Failed to delete superseded cloud image:", delErr);
      }
    }

    await recordAuditLog({
      adminId: admin.id,
      adminEmail: admin.email,
      action: "PRODUCT_IMAGE_REPLACED",
      resource: "ProductImage",
      resourceId: imageId,
      details: { productId, oldKey: existingImage.storageKey, newKey: uploadResult.storageKey },
    });

    return successResponse({ image: updated });
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Failed to replace image", 500);
  }
}
