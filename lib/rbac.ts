export type Role = "CUSTOMER" | "SUPPORT" | "MANAGER" | "ADMIN" | "SUPER_ADMIN";

export type Permission =
  | "products.read"
  | "products.create"
  | "products.update"
  | "products.delete"
  | "orders.read"
  | "orders.update"
  | "orders.refund"
  | "coupons.read"
  | "coupons.create"
  | "coupons.update"
  | "coupons.delete"
  | "inventory.read"
  | "inventory.update"
  | "users.read"
  | "users.update"
  | "users.delete"
  | "admin.audit"
  | "admin.security"
  | "admin.settings";

export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  CUSTOMER: [
    "products.read",
  ],
  SUPPORT: [
    "products.read",
    "orders.read",
    "orders.update",
    "inventory.read",
    "coupons.read",
    "users.read",
  ],
  MANAGER: [
    "products.read",
    "products.create",
    "products.update",
    "orders.read",
    "orders.update",
    "orders.refund",
    "inventory.read",
    "inventory.update",
    "coupons.read",
    "coupons.create",
    "coupons.update",
    "users.read",
    "admin.audit",
  ],
  ADMIN: [
    "products.read",
    "products.create",
    "products.update",
    "products.delete",
    "orders.read",
    "orders.update",
    "orders.refund",
    "inventory.read",
    "inventory.update",
    "coupons.read",
    "coupons.create",
    "coupons.update",
    "coupons.delete",
    "users.read",
    "users.update",
    "admin.audit",
    "admin.settings",
  ],
  SUPER_ADMIN: [
    "products.read",
    "products.create",
    "products.update",
    "products.delete",
    "orders.read",
    "orders.update",
    "orders.refund",
    "inventory.read",
    "inventory.update",
    "coupons.read",
    "coupons.create",
    "coupons.update",
    "coupons.delete",
    "users.read",
    "users.update",
    "users.delete",
    "admin.audit",
    "admin.security",
    "admin.settings",
  ],
};

/**
 * Checks whether a given role has a specific permission
 */
export function hasPermission(role: string, permission: Permission): boolean {
  const normalizedRole = role.toUpperCase() as Role;
  const permissions = ROLE_PERMISSIONS[normalizedRole];
  if (!permissions) return false;
  return permissions.includes(permission);
}

/**
 * Check if a role is an administrative/staff role
 */
export function isStaffRole(role: string): boolean {
  const normalized = role.toUpperCase();
  return ["SUPPORT", "MANAGER", "ADMIN", "SUPER_ADMIN"].includes(normalized);
}

/**
 * IDOR / Resource Ownership Check:
 * Grants access if:
 * 1. The user is an admin/staff with permission, OR
 * 2. The user is the verified owner of the resource.
 */
export function canAccessResource(
  currentUser: { id: string; role: string } | null,
  ownerUserId: string | null | undefined,
  requiredStaffPermission?: Permission
): boolean {
  if (!currentUser) return false;

  // If user owns the resource
  if (ownerUserId && currentUser.id === ownerUserId) {
    return true;
  }

  // If user is staff and has explicit permission
  if (requiredStaffPermission && hasPermission(currentUser.role, requiredStaffPermission)) {
    return true;
  }

  // Fallback: SUPER_ADMIN has full resource oversight
  if (currentUser.role === "SUPER_ADMIN") {
    return true;
  }

  return false;
}
