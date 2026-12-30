import { requirePermission } from "@/server/admin-guard";
import { prisma } from "@/lib/prisma";
import { errorResponse, successResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET() {
  const admin = await requirePermission("admin.audit");
  if (!admin) return errorResponse("Forbidden: Requires audit permission", 403);

  const [auditLogs, securityEvents] = await Promise.all([
    prisma.auditLog.findMany({
      take: 150,
      orderBy: { createdAt: "desc" },
    }),
    prisma.securityEvent.findMany({
      take: 150,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { email: true, name: true, role: true },
        },
      },
    }),
  ]);

  return successResponse({ auditLogs, securityEvents });
}
