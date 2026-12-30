import { NextRequest } from "next/server";
import { requireAdmin } from "@/server/admin-guard";
import { ImageCleanupService } from "@/server/image-cleanup";
import { errorResponse, successResponse } from "@/lib/api-response";
import { recordAuditLog } from "@/server/audit";

export const dynamic = "force-dynamic";

/**
 * POST /api/admin/images/cleanup
 * Scans storage objects and safely removes orphaned images that have no
 * corresponding database records, enforcing a 24-hour grace period.
 */
export async function POST(req: NextRequest) {
  const admin = await requireAdmin();
  if (!admin) return errorResponse("Unauthorized", 401);

  try {
    let gracePeriodHours = 24;
    try {
      const body = await req.json();
      if (typeof body?.gracePeriodHours === "number" && body.gracePeriodHours >= 1) {
        gracePeriodHours = body.gracePeriodHours;
      }
    } catch {
      // Body is optional
    }

    const result = await ImageCleanupService.cleanupOrphanImages(gracePeriodHours);

    await recordAuditLog({
      adminId: admin.id,
      adminEmail: admin.email,
      action: "ORPHAN_IMAGES_CLEANED",
      resource: "Storage",
      details: {
        gracePeriodHours,
        scannedFiles: result.scannedFiles,
        orphansIdentified: result.orphansIdentified,
        orphansRemoved: result.orphansRemoved,
      },
    });

    return successResponse({
      message: "Orphan image cleanup completed successfully",
      summary: result,
    });
  } catch (err: unknown) {
    console.error("Orphan image cleanup failed:", err);
    return errorResponse(
      err instanceof Error ? err.message : "Failed to execute orphan image cleanup",
      500
    );
  }
}
