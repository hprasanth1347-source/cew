import { getCurrentUser, UserPayload } from "@/lib/auth";
import { hasPermission, Permission, isStaffRole } from "@/lib/rbac";

export async function requireStaff(): Promise<UserPayload | null> {
  const user = await getCurrentUser();
  if (!user || !isStaffRole(user.role)) {
    return null;
  }
  return user;
}

export async function requireAdmin(): Promise<UserPayload | null> {
  const user = await getCurrentUser();
  if (!user || (user.role !== "ADMIN" && user.role !== "SUPER_ADMIN")) {
    return null;
  }
  return user;
}

export async function requireSuperAdmin(): Promise<UserPayload | null> {
  const user = await getCurrentUser();
  if (!user || user.role !== "SUPER_ADMIN") {
    return null;
  }
  return user;
}

export async function requirePermission(permission: Permission): Promise<UserPayload | null> {
  const user = await getCurrentUser();
  if (!user || !hasPermission(user.role, permission)) {
    return null;
  }
  return user;
}
