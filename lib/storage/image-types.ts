export interface ImageUploadOptions {
  folder?: string;
  productId?: string;
  variantId?: string;
  altText?: string;
  isPrimary?: boolean;
  tags?: string[];
}

export interface ImageUploadResult {
  imageUrl: string;
  storageKey: string;
  publicId?: string;
  width?: number;
  height?: number;
  fileSize: number;
  mimeType: string;
  thumbnailUrl?: string;
  optimizedUrls?: {
    thumbnail: string; // ~300px
    small: string;     // ~600px
    medium: string;    // ~1000px
    large: string;     // ~1600px
    original: string;
  };
}

export interface ImageOptimizationOptions {
  width?: number;
  height?: number;
  format?: "webp" | "avif" | "auto" | "jpg" | "png";
  quality?: number | "auto";
  crop?: "fill" | "fit" | "limit" | "thumb";
}

export interface ImageStorageProvider {
  name: string;
  uploadImage(
    buffer: Buffer,
    fileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult>;

  deleteImage(storageKey: string, publicId?: string): Promise<boolean>;

  replaceImage(
    oldStorageKey: string,
    oldPublicId: string | undefined,
    newBuffer: Buffer,
    newFileName: string,
    mimeType: string,
    options?: ImageUploadOptions
  ): Promise<ImageUploadResult>;

  getImageUrl(storageKey: string, publicId?: string): string;

  generateOptimizedUrl(
    storageKey: string,
    publicId: string | undefined,
    options: ImageOptimizationOptions
  ): string;

  generateThumbnailUrl(storageKey: string, publicId?: string, size?: number): string;
}
