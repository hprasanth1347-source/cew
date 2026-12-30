import { prisma } from "@/lib/prisma";
import { readdir, stat, unlink } from "fs/promises";
import path from "path";

export interface CleanupResult {
  scannedFiles: number;
  orphansIdentified: number;
  orphansRemoved: number;
  errors: string[];
}

export class ImageCleanupService {
  /**
   * Identifies and safely cleans up storage objects that have no corresponding
   * record in the database, observing a grace period (default 24 hours).
   */
  static async cleanupOrphanImages(gracePeriodHours = 24): Promise<CleanupResult> {
    const result: CleanupResult = {
      scannedFiles: 0,
      orphansIdentified: 0,
      orphansRemoved: 0,
      errors: [],
    };

    const gracePeriodMs = gracePeriodHours * 60 * 60 * 1000;
    const thresholdDate = new Date(Date.now() - gracePeriodMs);

    try {
      // 1. Fetch all active image references from ProductImage and BrandSettings
      const [productImages, brandSettings] = await Promise.all([
        prisma.productImage.findMany({
          select: { id: true, url: true, imageUrl: true, storageKey: true, publicId: true },
        }),
        prisma.brandSettings.findUnique({
          where: { id: "default" },
          select: { logo: true, logoDark: true, logoLight: true, mobileLogo: true, favicon: true, footerLogo: true },
        }),
      ]);

      const activeRefs = new Set<string>();

      for (const img of productImages) {
        if (img.url) activeRefs.add(path.basename(img.url));
        if (img.imageUrl) activeRefs.add(path.basename(img.imageUrl));
        if (img.storageKey) activeRefs.add(path.basename(img.storageKey));
        if (img.publicId) activeRefs.add(path.basename(img.publicId));
      }

      if (brandSettings) {
        Object.values(brandSettings).forEach((val) => {
          if (typeof val === "string" && val) activeRefs.add(path.basename(val));
        });
      }

      // 2. Scan local uploads folder
      const uploadsDir = path.join(process.cwd(), "public", "uploads");
      let localFiles: string[] = [];
      try {
        localFiles = await readdir(uploadsDir);
      } catch {
        // Directory may not exist yet
      }

      for (const file of localFiles) {
        result.scannedFiles++;
        // Skip .gitkeep or hidden files
        if (file.startsWith(".")) continue;

        const filePath = path.join(uploadsDir, file);
        try {
          const fileStat = await stat(filePath);

          // Check grace period: only clean up files older than gracePeriodHours
          if (fileStat.mtime < thresholdDate) {
            const isReferenced = activeRefs.has(file);
            if (!isReferenced) {
              result.orphansIdentified++;
              await unlink(filePath);
              result.orphansRemoved++;
            }
          }
        } catch (err: unknown) {
          result.errors.push(`Failed checking ${file}: ${err instanceof Error ? err.message : String(err)}`);
        }
      }
    } catch (err: unknown) {
      result.errors.push(`Global cleanup failure: ${err instanceof Error ? err.message : String(err)}`);
    }

    return result;
  }
}
