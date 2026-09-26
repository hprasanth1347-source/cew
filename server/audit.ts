import { prisma } from "@/lib/prisma";

export async function logAdminAction(
  adminId: string | null,
  adminEmail: string,
  action: string,
  resource: string,
  resourceId?: string,
  details?: Record<string, any>
) {
  try {
    await prisma.auditLog.create({
      data: {
        adminId: adminId || undefined,
        adminEmail,
        action,
        resource,
        resourceId,
        details: details ? JSON.stringify(details) : undefined,
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}
