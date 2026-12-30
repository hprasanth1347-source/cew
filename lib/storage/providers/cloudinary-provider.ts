import {
  ImageStorageProvider,
  ImageUploadOptions,
  ImageUploadResult,
  ImageOptimizationOptions,
} from "../image-types";
import crypto from "crypto";
import { hasRealCredential } from "../config-guard";

export class CloudinaryProvider implements ImageStorageProvider {
  name = "Cloudinary";
  private cloudName: string;
  private apiKey: string;
  private apiSecret: string;

  constructor(cloudName?: string, apiKey?: string, apiSecret?: string) {
    this.cloudName = cloudName || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME || "";
    this.apiKey = apiKey || process.env.CLOUDINARY_API_KEY || "";
    this.apiSecret = apiSecret || process.env.CLOUDINARY_API_SECRET || "";

    // Parse CLOUDINARY_URL if provided: cloudinary://api_key:api_secret@cloud_name
    const cloudinaryUrl = process.env.CLOUDINARY_URL;
    if (cloudinaryUrl && (!this.cloudName || !this.apiKey)) {
      try {
        const parsed = new URL(cloudinaryUrl);
        this.cloudName = parsed.hostname;
        this.apiKey = parsed.username;
        this.apiSecret = parsed.password;
      } catch (e) {
        console.warn("Failed to parse CLOUDINARY_URL:", e);
      }
    }
  }

  isConfigured(): boolean {
    return (
      hasRealCredential(this.cloudName) &&
      hasRealCredential(this.apiKey) &&
      hasRealCredential(this.apiSecret)
    );
  }

  async uploadImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    if (!this.isConfigured()) {
      throw new Error("Cloudinary provider is not fully configured with credentials.");
    }

    const timestamp = Math.round(Date.now() / 1000);
    const folder = options?.folder || (options?.productId ? `sidzil/products/${options.productId}` : "sidzil/products");
    const publicId = `${folder}/${crypto.randomUUID()}`;

    // Signature calculation for Cloudinary direct signed upload
    const paramsToSign = `folder=${folder}&public_id=${publicId}&timestamp=${timestamp}${this.apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const formData = new FormData();
    const blob = new Blob([new Uint8Array(buffer)], { type: mimeType });
    formData.append("file", blob, fileName);
    formData.append("api_key", this.apiKey);
    formData.append("timestamp", timestamp.toString());
    formData.append("signature", signature);
    formData.append("folder", folder);
    formData.append("public_id", publicId);

    const uploadUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/upload`;
    const response = await fetch(uploadUrl, {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Cloudinary upload failed: ${err}`);
    }

    const data = await response.json();
    const secureUrl = data.secure_url as string;
    const finalPublicId = data.public_id as string;
    const storageKey = finalPublicId;

    return {
      imageUrl: secureUrl,
      storageKey,
      publicId: finalPublicId,
      width: data.width,
      height: data.height,
      fileSize: data.bytes || buffer.length,
      mimeType: `image/${data.format || "webp"}`,
      thumbnailUrl: this.generateThumbnailUrl(storageKey, finalPublicId, 300),
      optimizedUrls: {
        thumbnail: this.generateOptimizedUrl(storageKey, finalPublicId, { width: 300, format: "auto" }),
        small: this.generateOptimizedUrl(storageKey, finalPublicId, { width: 600, format: "auto" }),
        medium: this.generateOptimizedUrl(storageKey, finalPublicId, { width: 1000, format: "auto" }),
        large: this.generateOptimizedUrl(storageKey, finalPublicId, { width: 1600, format: "auto" }),
        original: secureUrl,
      },
    };
  }

  async deleteImage(storageKey: string, publicId?: string): Promise<boolean> {
    if (!this.isConfigured()) return false;
    const idToDelete = publicId || storageKey;
    const timestamp = Math.round(Date.now() / 1000);
    const paramsToSign = `public_id=${idToDelete}&timestamp=${timestamp}${this.apiSecret}`;
    const signature = crypto.createHash("sha1").update(paramsToSign).digest("hex");

    const formData = new FormData();
    formData.append("public_id", idToDelete);
    formData.append("api_key", this.apiKey);
    formData.append("timestamp", timestamp.toString());
    formData.append("signature", signature);

    const destroyUrl = `https://api.cloudinary.com/v1_1/${this.cloudName}/image/destroy`;
    const res = await fetch(destroyUrl, { method: "POST", body: formData });
    return res.ok;
  }

  async replaceImage(
    oldStorageKey: string,
    oldPublicId: string | undefined,
    newBuffer: Buffer,
    newFileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    // 1. Upload new image first
    const newResult = await this.uploadImage(newBuffer, newFileName, mimeType, options);

    // 2. Safely delete old image object after new image upload is verified
    try {
      await this.deleteImage(oldStorageKey, oldPublicId);
    } catch (err) {
      console.warn("Failed to delete superseded Cloudinary image:", err);
    }

    return newResult;
  }

  getImageUrl(storageKey: string, publicId?: string): string {
    const id = publicId || storageKey;
    return `https://res.cloudinary.com/${this.cloudName}/image/upload/f_auto,q_auto/${id}`;
  }

  generateOptimizedUrl(
    storageKey: string,
    publicId: string | undefined,
    options: ImageOptimizationOptions
  ): string {
    const id = publicId || storageKey;
    const transforms: string[] = ["f_auto", "q_auto"];
    if (options.width) transforms.push(`w_${options.width}`);
    if (options.height) transforms.push(`h_${options.height}`);
    if (options.crop) transforms.push(`c_${options.crop}`);
    if (options.format && options.format !== "auto") transforms.push(`f_${options.format}`);

    return `https://res.cloudinary.com/${this.cloudName}/image/upload/${transforms.join(",")}/${id}`;
  }

  generateThumbnailUrl(storageKey: string, publicId?: string, size = 300): string {
    const id = publicId || storageKey;
    return `https://res.cloudinary.com/${this.cloudName}/image/upload/c_thumb,w_${size},h_${size},f_auto,q_auto/${id}`;
  }
}
