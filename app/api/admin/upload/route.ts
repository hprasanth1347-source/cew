import { NextRequest } from "next/server";
import { requireAdmin } from "@/server/admin-guard";
import { errorResponse, successResponse } from "@/lib/api-response";
import { ImageValidator } from "@/lib/storage/image-validator";
import { imageStorage } from "@/lib/storage/image-storage-service";
import { recordAuditLog } from "@/server/audit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Forbidden", 403);

  try {
    const formData = await req.formData();
    const files = formData.getAll("files") as File[];
    const singleFile = formData.get("file") as File | null;
    const folder = (formData.get("folder") as string) || "general";

    const filesToProcess: File[] = [];
    if (files && files.length > 0) {
      filesToProcess.push(...files.filter((f) => f && typeof f.arrayBuffer === "function"));
    }
    if (singleFile && typeof singleFile.arrayBuffer === "function" && !filesToProcess.includes(singleFile)) {
      filesToProcess.push(singleFile);
    }

    if (filesToProcess.length === 0) {
      return errorResponse("No image file provided", 400);
    }

    const uploadedUrls: { url: string; storageKey: string; name: string }[] = [];

    for (const file of filesToProcess) {
      const buffer = Buffer.from(await file.arrayBuffer());

      // Validate with ImageValidator (anti-spoofing magic bytes check)
      const validation = ImageValidator.validate(buffer, file.name, file.type, folder);
      if (!validation.valid) {
        return errorResponse(validation.error, 400);
      }

      // Upload via ImageStorageService abstraction
      const uploadResult = await imageStorage.uploadImage(
        buffer,
        file.name,
        validation.mimeType,
        { folder: `sidzil/${folder}` }
      );

      uploadedUrls.push({
        url: uploadResult.imageUrl,
        storageKey: uploadResult.storageKey,
        name: file.name,
      });
    }

    await recordAuditLog({
      adminId: admin.id,
      adminEmail: admin.email,
      action: "GENERAL_IMAGE_UPLOADED",
      resource: "CloudStorage",
      resourceId: uploadedUrls[0]?.storageKey,
      details: { count: uploadedUrls.length, folder },
    });

    return successResponse({
      files: uploadedUrls,
      url: uploadedUrls[0].url,
    });
  } catch (err: unknown) {
    console.error("Upload error:", err);
    return errorResponse(err instanceof Error ? err.message : "Failed to process file upload", 500);
  }
}
