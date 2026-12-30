import crypto from "crypto";
import { NextRequest } from "next/server";

/**
 * Verifies cron triggers using timing-safe comparison for both Vercel Cron
 * (`Authorization: Bearer <CRON_SECRET>`) and manual webhook triggers (`x-cron-secret`).
 */
export function isAuthorizedCronRequest(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET || process.env.AUTH_SECRET;
  if (!secret) return false;

  const authHeader = req.headers.get("authorization");
  const bearerToken =
    authHeader && authHeader.toLowerCase().startsWith("bearer ")
      ? authHeader.slice(7).trim()
      : null;
  const headerSecret = req.headers.get("x-cron-secret")?.trim() || null;

  const candidate = bearerToken || headerSecret;
  if (!candidate) return false;

  const expectedBuf = Buffer.from(secret);
  const candidateBuf = Buffer.from(candidate);
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}
