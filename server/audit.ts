import { prisma } from "@/lib/prisma";

export interface AuditLogParams {
  adminId?: string | null;
  adminEmail: string;
  action: string;
  resource: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
  requestId?: string;
  status?: "SUCCESS" | "FAILED" | "DENIED";
}

/**
 * Recursive sanitization filter to prevent accidental leakage of credentials,
 * tokens, passwords, or PII into audit logs (Section 20 Web Security Standard).
 */
export function redactSensitiveData(obj: unknown): unknown {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(redactSensitiveData);

  const SENSITIVE_KEY_REGEX =
    /(password|passwd|token|secret|authorization|cookie|session|key|cvv|cardnumber|creditcard|recoverycode)/i;

  const sanitized: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (SENSITIVE_KEY_REGEX.test(k)) {
      sanitized[k] = "[REDACTED]";
    } else if (typeof v === "object" && v !== null) {
      sanitized[k] = redactSensitiveData(v);
    } else {
      sanitized[k] = v;
    }
  }
  return sanitized;
}

export async function logAdminAction(
  adminIdOrParams: string | null | AuditLogParams,
  adminEmail?: string,
  action?: string,
  resource?: string,
  resourceId?: string,
  details?: Record<string, unknown>
) {
  try {
    if (typeof adminIdOrParams === "object" && adminIdOrParams !== null && "adminEmail" in adminIdOrParams) {
      const p = adminIdOrParams as AuditLogParams;
      const scrubbedDetails = p.details ? redactSensitiveData(p.details) : undefined;
      await prisma.auditLog.create({
        data: {
          adminId: p.adminId || undefined,
          adminEmail: p.adminEmail,
          action: p.action,
          resource: p.resource,
          resourceId: p.resourceId,
          details: scrubbedDetails ? JSON.stringify(scrubbedDetails) : undefined,
          ipAddress: p.ipAddress,
          userAgent: p.userAgent?.slice(0, 500),
          requestId: p.requestId,
          status: p.status || "SUCCESS",
        },
      });
      return;
    }

    // Backward-compatible overload
    const scrubbedDetails = details ? redactSensitiveData(details) : undefined;
    await prisma.auditLog.create({
      data: {
        adminId: (adminIdOrParams as string) || undefined,
        adminEmail: adminEmail || "system@sidzil.com",
        action: action || "SYSTEM_EVENT",
        resource: resource || "System",
        resourceId,
        details: scrubbedDetails ? JSON.stringify(scrubbedDetails) : undefined,
        status: "SUCCESS",
      },
    });
  } catch (err) {
    console.error("Failed to write audit log:", err);
  }
}

export const recordAuditLog = logAdminAction;
