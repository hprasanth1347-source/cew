import { NextRequest } from "next/server";
import { ProductImage } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/server/admin-guard";
import { ImageValidator } from "@/lib/storage/image-validator";
import { imageStorage } from "@/lib/storage/image-storage-service";
import { errorResponse, successResponse } from "@/lib/api-response";
import { recordAuditLog } from "@/server/audit";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/products/:id/images
 * Authenticated admin endpoint to upload and link cloud images to a product.
 */
export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Unauthorized", 401);

  const productId = params.id;

  try {
    // 1. Verify product exists
    const product = await prisma.product.findUnique({
      where: { id: productId },
      include: { images: true },
    });

    if (!product) {
      return errorResponse("Product not found", 404);
    }

    const formData = await req.formData();
    const files = formData.getAll("files") as File[];
    const singleFile = formData.get("file") as File | null;
    const variantId = formData.get("variantId") as string | null;
    const altText = (formData.get("altText") as string | null) || product.name;
    const isPrimaryInput = formData.get("isPrimary") === "true";

    const filesToProcess: File[] = [];
    if (files && files.length > 0) {
      filesToProcess.push(...files.filter((f) => f && typeof f.arrayBuffer === "function"));
    }
    if (singleFile && typeof singleFile.arrayBuffer === "function" && !filesToProcess.includes(singleFile)) {
      filesToProcess.push(singleFile);
    }

    if (filesToProcess.length === 0) {
      return errorResponse("No image file provided for upload", 400);
    }

    const results: ProductImage[] = [];
    let currentSortOrder = product.images.length;

    for (const file of filesToProcess) {
      const buffer = Buffer.from(await file.arrayBuffer());

      // 2. Validate MIME, magic bytes, dimensions, and size
      const validation = ImageValidator.validate(
        buffer,
        file.name,
        file.type,
        productId
      );

      if (!validation.valid) {
        return errorResponse(validation.error, 400);
      }

      // 3. Upload to cloud object storage (Cloudinary / Supabase / CDN)
      const uploadResult = await imageStorage.uploadImage(
        buffer,
        file.name,
        validation.mimeType,
        {
          productId,
          variantId: variantId || undefined,
          altText,
        }
      );

      const isFirstImage: boolean = product.images.length === 0 && results.length === 0;
      const isPrimary: boolean = Boolean(isPrimaryInput || isFirstImage);

      // 4. Atomic database insertion
      try {
        const imageRecord = await prisma.$transaction(async (tx) => {
          if (isPrimary) {
            // Unset previous primary image
            await tx.productImage.updateMany({
              where: { productId, isPrimary: true },
              data: { isPrimary: false },
            });
          }

          return tx.productImage.create({
            data: {
              productId,
              variantId: variantId || null,
              imageUrl: uploadResult.imageUrl,
              storageKey: uploadResult.storageKey,
              publicId: uploadResult.publicId || null,
              altText,
              width: uploadResult.width || null,
              height: uploadResult.height || null,
              fileSize: uploadResult.fileSize,
              mimeType: uploadResult.mimeType,
              sortOrder: currentSortOrder++,
              isPrimary,
              // Backward compatibility
              url: uploadResult.imageUrl,
              alt: altText,
              position: currentSortOrder,
            },
          });
        });

        results.push(imageRecord);
      } catch (dbError) {
        // 5. Cleanup cloud object if DB insertion fails
        console.error("Database insertion failed, rolling back cloud object:", dbError);
        try {
          await imageStorage.deleteImage(uploadResult.storageKey, uploadResult.publicId);
        } catch (cleanupError) {
          console.error("Failed to delete orphaned cloud object:", cleanupError);
        }
        throw dbError;
      }
    }

    await recordAuditLog({
      adminId: admin.id,
      adminEmail: admin.email,
      action: "PRODUCT_IMAGE_UPLOADED",
      resource: "ProductImage",
      resourceId: results[0]?.id,
      details: { productId, uploadedCount: results.length },
    });

    return successResponse(
      {
        images: results,
        primaryImage: results.find((r) => r.isPrimary) || results[0],
      },
      201
    );
  } catch (err: unknown) {
    console.error("Product image upload handler error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to upload product images", 500);
  }
}

/**
 * GET /api/admin/products/:id/images
 * Lists all images for a product with responsive sizes
 */
export async function GET(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const images = await prisma.productImage.findMany({
      where: { productId: params.id },
      orderBy: { sortOrder: "asc" },
      include: { variant: { select: { id: true, size: true, color: true, sku: true } } },
    });

    const formatted = images.map((img) => ({
      ...img,
      thumbnailUrl: imageStorage.generateThumbnailUrl(img.storageKey, img.publicId || undefined, 300),
      mediumUrl: imageStorage.generateOptimizedUrl(img.storageKey, img.publicId || undefined, { width: 1000 }),
    }));

    return successResponse({ images: formatted });
  } catch (err: unknown) {
    return errorResponse(err instanceof Error ? err.message : "Failed to retrieve images", 500);
  }
}
