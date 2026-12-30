import {
  ImageStorageProvider,
  ImageUploadOptions,
  ImageUploadResult,
  ImageOptimizationOptions,
} from "./image-types";
import { CloudinaryProvider } from "./providers/cloudinary-provider";
import { SupabaseStorageProvider } from "./providers/supabase-provider";
import { LocalCdnProvider } from "./providers/local-cdn-provider";

export class ImageStorageService {
  private static instance: ImageStorageService;
  private provider: ImageStorageProvider;

  private constructor() {
    const supabase = new SupabaseStorageProvider();
    const cloudinary = new CloudinaryProvider();

    if (supabase.isConfigured()) {
      this.provider = supabase;
    } else if (cloudinary.isConfigured()) {
      this.provider = cloudinary;
    } else {
      this.provider = new LocalCdnProvider();
    }
  }

  public static getInstance(): ImageStorageService {
    if (!ImageStorageService.instance) {
      ImageStorageService.instance = new ImageStorageService();
    }
    return ImageStorageService.instance;
  }

  /**
   * Set custom provider at runtime if required.
   */
  public setProvider(provider: ImageStorageProvider) {
    this.provider = provider;
  }

  public getProviderName(): string {
    return this.provider.name;
  }

  public async uploadImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    return this.provider.uploadImage(buffer, fileName, mimeType, options);
  }

  public async deleteImage(storageKey: string, publicId?: string): Promise<boolean> {
    return this.provider.deleteImage(storageKey, publicId);
  }

  public async replaceImage(
    oldStorageKey: string,
    oldPublicId: string | undefined,
    newBuffer: Buffer,
    newFileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult> {
    return this.provider.replaceImage(
      oldStorageKey,
      oldPublicId,
      newBuffer,
      newFileName,
      mimeType,
      options
    );
  }

  public getImageUrl(storageKey: string, publicId?: string): string {
    return this.provider.getImageUrl(storageKey, publicId);
  }

  public generateOptimizedUrl(
    storageKey: string,
    publicId: string | undefined,
    options: ImageOptimizationOptions
  ): string {
    return this.provider.generateOptimizedUrl(storageKey, publicId, options);
  }

  public generateThumbnailUrl(
    storageKey: string,
    publicId?: string,
    size = 300
  ): string {
    return this.provider.generateThumbnailUrl(storageKey, publicId, size);
  }
}

export const imageStorage = ImageStorageService.getInstance();
