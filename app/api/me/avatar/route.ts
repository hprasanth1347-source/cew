import { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { errorResponse, successResponse } from "@/lib/api-response";
import { prisma } from "@/lib/prisma";
import { imageStorage } from "@/lib/storage/image-storage-service";
import { ImageValidator } from "@/lib/storage/image-validator";
import { rateLimit } from "@/lib/rate-limit";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const ip = req.headers.get("x-forwarded-for") || "unknown";
    const limiter = rateLimit(`avatar_upload_${user.id}_${ip}`, 5, 60);
    if (!limiter.success) {
      return errorResponse("Too many upload requests. Please wait a minute.", 429);
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return errorResponse("No image file provided", 400);
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const validation = ImageValidator.validate(
      buffer,
      file.name,
      file.type,
      `avatars-${user.id}`
    );

    if (!validation.valid) {
      return errorResponse(validation.error, 400);
    }

    // Upload via ImageStorageService (Cloudinary / Supabase / Local CDN)
    const uploadResult = await imageStorage.uploadImage(
      buffer,
      file.name,
      validation.mimeType,
      {
        folder: "sidzil/avatars",
        tags: ["user-avatar", user.id],
      }
    );

    // Update user in database
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        avatar: uploadResult.imageUrl,
        image: uploadResult.imageUrl,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        image: true,
      },
    });

    return successResponse({
      avatarUrl: uploadResult.imageUrl,
      user: {
        ...updatedUser,
        avatar: updatedUser.avatar || updatedUser.image,
      },
      message: "Avatar uploaded successfully",
    });
  } catch (err: unknown) {
    console.error("Avatar upload error:", err);
    return errorResponse("Failed to upload avatar", 500);
  }
}

export async function DELETE() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return errorResponse("Unauthorized", 401);
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        avatar: null,
        image: null,
      },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        avatar: true,
        image: true,
      },
    });

    return successResponse({
      user: {
        ...updatedUser,
        avatar: null,
      },
      message: "Avatar removed successfully",
    });
  } catch (err: unknown) {
    console.error("Avatar removal error:", err);
    return errorResponse("Failed to remove avatar", 500);
  }
}
