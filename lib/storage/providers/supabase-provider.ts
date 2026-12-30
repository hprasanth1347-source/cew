import {
  ImageStorageProvider,
  ImageUploadOptions,
  ImageUploadResult,
  ImageOptimizationOptions,
} from "../image-types";
import { createClient, SupabaseClient } from "@supabase/supabase-js";
import crypto from "crypto";
import { hasRealCredential } from "../config-guard";

export class SupabaseStorageProvider implements ImageStorageProvider {
  name = "SupabaseStorage";
  private supabase: SupabaseClient | null = null;
  private bucketName = process.env.SUPABASE_STORAGE_BUCKET || "product-images";
  private projectUrl: string;

  constructor() {
    const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
    const rawKey =
      process.env.SUPABASE_SERVICE_ROLE_KEY ||
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
      "";

    this.projectUrl = hasRealCredential(rawUrl) ? rawUrl.trim() : "";
    const serviceRoleKey = hasRealCredential(rawKey) ? rawKey.trim() : "";

    if (this.projectUrl && serviceRoleKey) {
      this.supabase = createClient(this.projectUrl, serviceRoleKey);
    }
  }

  isConfigured(): boolean {
    return Boolean(this.supabase && this.projectUrl);
  }

  async uploadImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    if (!this.supabase) {
      throw new Error("Supabase storage is not configured.");
    }

    const cleanFolder = options?.folder
      ? options.folder.replace(/^\/+|\/+$/g, "")
      : options?.productId
      ? `products/${options.productId}`
      : "products/general";
    const ext = fileName.split(".").pop() || "webp";
    const storageKey = `${cleanFolder}/${crypto.randomUUID()}.${ext}`;

    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .upload(storageKey, buffer, {
        contentType: mimeType,
        cacheControl: "31536000, immutable",
        upsert: false,
      });

    if (error) {
      throw new Error(`Supabase storage upload failed: ${error.message}`);
    }

    const { data: publicUrlData } = this.supabase.storage
      .from(this.bucketName)
      .getPublicUrl(storageKey);

    const publicUrl = publicUrlData.publicUrl;

    return {
      imageUrl: publicUrl,
      storageKey,
      publicId: storageKey,
      fileSize: buffer.length,
      mimeType,
      thumbnailUrl: this.generateThumbnailUrl(storageKey),
      optimizedUrls: {
        thumbnail: this.generateOptimizedUrl(storageKey, storageKey, { width: 300 }),
        small: this.generateOptimizedUrl(storageKey, storageKey, { width: 600 }),
        medium: this.generateOptimizedUrl(storageKey, storageKey, { width: 1000 }),
        large: this.generateOptimizedUrl(storageKey, storageKey, { width: 1600 }),
        original: publicUrl,
      },
    };
  }

  async deleteImage(storageKey: string): Promise<boolean> {
    if (!this.supabase) return false;
    const { error } = await this.supabase.storage
      .from(this.bucketName)
      .remove([storageKey]);
    return !error;
  }

  async replaceImage(
    oldStorageKey: string,
    _oldPublicId: string | undefined,
    newBuffer: Buffer,
    newFileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    const newResult = await this.uploadImage(newBuffer, newFileName, mimeType, options);
    try {
      await this.deleteImage(oldStorageKey);
    } catch (err) {
      console.warn("Failed to delete old Supabase storage object:", err);
    }
    return newResult;
  }

  getImageUrl(storageKey: string): string {
    if (!this.supabase) return "";
    const { data } = this.supabase.storage.from(this.bucketName).getPublicUrl(storageKey);
    return data.publicUrl;
  }

  generateOptimizedUrl(
    storageKey: string,
    _publicId: string | undefined,
    options: ImageOptimizationOptions
  ): string {
    if (!this.supabase) return "";
    const { data } = this.supabase.storage.from(this.bucketName).getPublicUrl(storageKey, {
      transform: {
        width: options.width,
        height: options.height,
        quality: typeof options.quality === "number" ? options.quality : 85,
        format: options.format === "auto" ? "origin" : undefined,
      },
    });
    return data.publicUrl;
  }

  generateThumbnailUrl(storageKey: string, _publicId?: string, size = 300): string {
    return this.generateOptimizedUrl(storageKey, undefined, { width: size, height: size });
  }
}
