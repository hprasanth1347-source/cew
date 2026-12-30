import crypto from "crypto";

export interface ValidationSuccess {
  valid: true;
  mimeType: string;
  extension: string;
  sanitizedStorageKey: string;
  size: number;
}

export interface ValidationFailure {
  valid: false;
  error: string;
}

export type ValidationResult = ValidationSuccess | ValidationFailure;

export const MAX_UPLOAD_SIZE = 10 * 1024 * 1024; // 10 Megabytes

export class ImageValidator {
  /**
   * Inspects buffer bytes and validates against genuine image magic signatures.
   * NEVER trusts client-supplied MIME or extension alone.
   */
  static validate(
    buffer: Buffer,
    originalName: string,
    declaredMime: string,
    productId?: string
  ): ValidationResult {
    if (!buffer || buffer.length === 0) {
      return { valid: false, error: "Empty or missing file buffer" };
    }

    if (buffer.length > MAX_UPLOAD_SIZE) {
      return {
        valid: false,
        error: `File size (${(buffer.length / (1024 * 1024)).toFixed(2)} MB) exceeds the maximum allowed limit of 10 MB`,
      };
    }

    if (buffer.length < 12) {
      return { valid: false, error: "File header too short to be a valid image" };
    }

    // Explicit rejection of SVG, HTML, and script payloads to prevent Stored XSS
    const lowerName = originalName.toLowerCase();
    const lowerMime = declaredMime.toLowerCase();
    if (
      lowerName.endsWith(".svg") ||
      lowerName.endsWith(".html") ||
      lowerName.endsWith(".htm") ||
      lowerName.endsWith(".exe") ||
      lowerName.endsWith(".js") ||
      lowerMime.includes("svg") ||
      lowerMime.includes("html") ||
      lowerMime.includes("xml")
    ) {
      return {
        valid: false,
        error: "Executable files, scripts, HTML, and SVG formats are strictly prohibited for security.",
      };
    }

    // Magic bytes verification
    const isJpeg =
      buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;

    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;

    const isWebp =
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP";

    // AVIF has 'ftyp' at offset 4 and compatible brand like 'avif' or 'mif1'
    const ftypMarker = buffer.subarray(4, 8).toString("ascii");
    const brand = buffer.subarray(8, 12).toString("ascii");
    const isAvif = ftypMarker === "ftyp" && (brand === "avif" || brand === "mif1" || brand === "avis");

    if (!isJpeg && !isPng && !isWebp && !isAvif) {
      return {
        valid: false,
        error: "Invalid file signature. Only authentic JPEG, PNG, WebP, and AVIF image formats are accepted.",
      };
    }

    let detectedMime = "image/jpeg";
    let canonicalExt = "jpg";

    if (isJpeg) {
      detectedMime = "image/jpeg";
      canonicalExt = "jpg";
    } else if (isPng) {
      detectedMime = "image/png";
      canonicalExt = "png";
    } else if (isWebp) {
      detectedMime = "image/webp";
      canonicalExt = "webp";
    } else if (isAvif) {
      detectedMime = "image/avif";
      canonicalExt = "avif";
    }

    // Generate safe cryptographically random storage key
    // Rule: NEVER use user-controlled filenames directly as storage paths
    const uniqueId = crypto.randomUUID();
    const productNamespace = productId ? productId.replace(/[^a-zA-Z0-9_-]/g, "") : "general";
    const sanitizedStorageKey = `products/${productNamespace}/${uniqueId}.${canonicalExt}`;

    return {
      valid: true,
      mimeType: detectedMime,
      extension: canonicalExt,
      sanitizedStorageKey,
      size: buffer.length,
    };
  }
}
