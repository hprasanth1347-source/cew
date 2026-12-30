import {
  ImageStorageProvider,
  ImageUploadOptions,
  ImageUploadResult,
  ImageOptimizationOptions,
} from "../image-types";
import { writeFile, unlink, mkdir } from "fs/promises";
import path from "path";
import crypto from "crypto";

export class LocalCdnProvider implements ImageStorageProvider {
  name = "LocalCDN";
  private uploadDir: string;
  private cdnBaseUrl: string;

  constructor() {
    this.uploadDir = path.join(process.cwd(), "public", "uploads");
    this.cdnBaseUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
  }

  async uploadImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    await mkdir(this.uploadDir, { recursive: true });

    const ext = fileName.split(".").pop() || "webp";
    const uniqueId = crypto.randomUUID();
    const folder = options?.productId ? `prod_${options.productId.slice(0, 12)}` : "general";
    const storageKey = `products/${folder}/${uniqueId}.${ext}`;
    const localFileName = `${folder}_${uniqueId}.${ext}`;
    const localFilePath = path.join(this.uploadDir, localFileName);

    await writeFile(localFilePath, buffer);

    const relativeUrl = `/uploads/${localFileName}`;
    const fullUrl = this.cdnBaseUrl ? `${this.cdnBaseUrl}${relativeUrl}` : relativeUrl;

    return {
      imageUrl: fullUrl,
      storageKey,
      publicId: localFileName,
      fileSize: buffer.length,
      mimeType,
      thumbnailUrl: fullUrl,
      optimizedUrls: {
        thumbnail: fullUrl,
        small: fullUrl,
        medium: fullUrl,
        large: fullUrl,
        original: fullUrl,
      },
    };
  }

  async deleteImage(storageKey: string, publicId?: string): Promise<boolean> {
    try {
      const fileName = publicId || path.basename(storageKey);
      const filePath = path.join(this.uploadDir, fileName);
      await unlink(filePath);
      return true;
    } catch {
      return false;
    }
  }

  async replaceImage(
    oldStorageKey: string,
    oldPublicId: string | undefined,
    newBuffer: Buffer,
    newFileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    const newResult = await this.uploadImage(newBuffer, newFileName, mimeType, options);
    try {
      await this.deleteImage(oldStorageKey, oldPublicId);
    } catch (err) {
      console.warn("Local storage replace cleanup warning:", err);
    }
    return newResult;
  }

  getImageUrl(storageKey: string, publicId?: string): string {
    const fileName = publicId || path.basename(storageKey);
    return `/uploads/${fileName}`;
  }

  generateOptimizedUrl(
    storageKey: string,
    publicId: string | undefined,
    _options: ImageOptimizationOptions
  ): string {
    void _options;
    return this.getImageUrl(storageKey, publicId);
  }

  generateThumbnailUrl(storageKey: string, publicId?: string): string {
    return this.getImageUrl(storageKey, publicId);
  }
}
