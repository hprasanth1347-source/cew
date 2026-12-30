import { describe, it } from "node:test";
import assert from "node:assert";
import {
  hasPermission,
  isStaffRole,
  canAccessResource,
} from "../lib/rbac";

describe("RBAC & Object-Level Authorization (BOLA/IDOR) Tests", () => {
  it("Validates strict role permission boundaries", () => {
    // Customer cannot modify products or update inventory
    assert.strictEqual(hasPermission("CUSTOMER", "products.read"), true);
    assert.strictEqual(hasPermission("CUSTOMER", "products.create"), false);
    assert.strictEqual(hasPermission("CUSTOMER", "inventory.update"), false);

    // Support staff can view orders and update orders, but cannot delete products
    assert.strictEqual(hasPermission("SUPPORT", "orders.read"), true);
    assert.strictEqual(hasPermission("SUPPORT", "orders.update"), true);
    assert.strictEqual(hasPermission("SUPPORT", "products.delete"), false);

    // Admin has full catalog & coupon permissions
    assert.strictEqual(hasPermission("ADMIN", "products.delete"), true);
    assert.strictEqual(hasPermission("ADMIN", "coupons.delete"), true);

    // Super Admin has security and audit permissions
    assert.strictEqual(hasPermission("SUPER_ADMIN", "admin.security"), true);
    assert.strictEqual(hasPermission("SUPER_ADMIN", "users.delete"), true);
  });

  it("Accurately identifies staff roles", () => {
    assert.strictEqual(isStaffRole("CUSTOMER"), false);
    assert.strictEqual(isStaffRole("SUPPORT"), true);
    assert.strictEqual(isStaffRole("MANAGER"), true);
    assert.strictEqual(isStaffRole("ADMIN"), true);
    assert.strictEqual(isStaffRole("SUPER_ADMIN"), true);
  });

  it("Enforces strict BOLA/IDOR resource ownership protection", () => {
    const customerUser = { id: "usr_alice", role: "CUSTOMER" };
    const attackerUser = { id: "usr_bob", role: "CUSTOMER" };
    const supportUser = { id: "usr_support", role: "SUPPORT" };
    const superAdminUser = { id: "usr_superadmin", role: "SUPER_ADMIN" };

    const resourceOwnerId = "usr_alice";

    // 1. Owner can access their own resource
    assert.strictEqual(canAccessResource(customerUser, resourceOwnerId), true);

    // 2. Attacker CANNOT access another user's resource
    assert.strictEqual(canAccessResource(attackerUser, resourceOwnerId), false);

    // 3. Unauthenticated requests are always denied
    assert.strictEqual(canAccessResource(null, resourceOwnerId), false);

    // 4. Support user with required permission CAN access
    assert.strictEqual(canAccessResource(supportUser, resourceOwnerId, "orders.read"), true);

    // 5. Support user WITHOUT required permission is denied
    assert.strictEqual(canAccessResource(supportUser, resourceOwnerId, "admin.security"), false);

    // 6. Super Admin has overarching access
    assert.strictEqual(canAccessResource(superAdminUser, resourceOwnerId), true);
  });
});
