import test from "node:test";
import assert from "node:assert/strict";
import { NextRequest } from "next/server";
import { hasRealCredential } from "../lib/storage/config-guard";
import { isAuthorizedCronRequest } from "../lib/cron-auth";

test("hasRealCredential rejects empty and placeholder values", () => {
  assert.equal(hasRealCredential(undefined), false);
  assert.equal(hasRealCredential(""), false);
  assert.equal(hasRealCredential("   "), false);
  assert.equal(hasRealCredential("demo"), false);
  assert.equal(hasRealCredential("your_cloudinary_key"), false);
  assert.equal(hasRealCredential("placeholder_secret"), false);
  assert.equal(hasRealCredential("<SET>"), false);
  assert.equal(hasRealCredential("https://xyzcompany.supabase.co"), true);
  assert.equal(hasRealCredential("eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.real"), true);
});

test("isAuthorizedCronRequest validates Vercel Bearer CRON_SECRET and x-cron-secret", () => {
  const prevCronSecret = process.env.CRON_SECRET;
  process.env.CRON_SECRET = "super-secure-vercel-cron-secret-123";

  try {
    const bearerReq = new NextRequest("https://sidzil.com/api/admin/orders/cleanup-abandoned", {
      headers: { authorization: "Bearer super-secure-vercel-cron-secret-123" },
    });
    assert.equal(isAuthorizedCronRequest(bearerReq), true);

    const legacyHeaderReq = new NextRequest("https://sidzil.com/api/admin/orders/cleanup-abandoned", {
      headers: { "x-cron-secret": "super-secure-vercel-cron-secret-123" },
    });
    assert.equal(isAuthorizedCronRequest(legacyHeaderReq), true);

    const wrongReq = new NextRequest("https://sidzil.com/api/admin/orders/cleanup-abandoned", {
      headers: { authorization: "Bearer wrong-secret" },
    });
    assert.equal(isAuthorizedCronRequest(wrongReq), false);

    const missingReq = new NextRequest("https://sidzil.com/api/admin/orders/cleanup-abandoned");
    assert.equal(isAuthorizedCronRequest(missingReq), false);
  } finally {
    if (prevCronSecret === undefined) {
      delete process.env.CRON_SECRET;
    } else {
      process.env.CRON_SECRET = prevCronSecret;
    }
  }
});
