import { Ratelimit } from "@upstash/ratelimit";
import { getUpstashClient } from "@/lib/redis";

interface RateLimitRecord {
  count: number;
  resetAt: number;
}

export interface RateLimitResult {
  success: boolean;
  remaining: number;
  reset: number;
}

const memoryStore = new Map<string, RateLimitRecord>();
const upstashLimiters = new Map<string, Ratelimit>();

// Periodic cleanup to avoid unbounded memory growth
let lastCleanup = Date.now();
function pruneExpiredRecords() {
  const now = Date.now();
  if (now - lastCleanup < 60000 && memoryStore.size < 5000) return;
  lastCleanup = now;

  memoryStore.forEach((record, key) => {
    if (now > record.resetAt) {
      memoryStore.delete(key);
    }
  });
}

/**
 * In-memory synchronous rate limiter (used as fallback when Upstash Redis is not configured).
 */
export function rateLimit(
  identifier: string,
  limit: number = 10,
  windowSeconds: number = 60
): RateLimitResult {
  pruneExpiredRecords();

  const now = Date.now();
  const windowMs = windowSeconds * 1000;
  const record = memoryStore.get(identifier);

  if (!record || now > record.resetAt) {
    memoryStore.set(identifier, { count: 1, resetAt: now + windowMs });
    return { success: true, remaining: limit - 1, reset: now + windowMs };
  }

  if (record.count >= limit) {
    return { success: false, remaining: 0, reset: record.resetAt };
  }

  record.count += 1;
  return { success: true, remaining: limit - record.count, reset: record.resetAt };
}

function getUpstashLimiter(limit: number, windowSeconds: number): Ratelimit | null {
  const upstash = getUpstashClient();
  if (!upstash) return null;

  const cacheKey = `${limit}:${windowSeconds}`;
  let instance = upstashLimiters.get(cacheKey);
  if (!instance) {
    instance = new Ratelimit({
      redis: upstash,
      limiter: Ratelimit.slidingWindow(limit, `${windowSeconds} s`),
      prefix: "sidzil:rl",
      analytics: false,
    });
    upstashLimiters.set(cacheKey, instance);
  }
  return instance;
}

/**
 * Distributed rate limiter backed by Upstash Redis on serverless deployments,
 * transparently falling back to in-memory limiting locally or on transient Redis errors.
 */
export async function rateLimitDistributed(
  identifier: string,
  limit: number = 10,
  windowSeconds: number = 60
): Promise<RateLimitResult> {
  const limiter = getUpstashLimiter(limit, windowSeconds);
  if (!limiter) {
    return rateLimit(identifier, limit, windowSeconds);
  }

  try {
    const res = await limiter.limit(identifier);
    return {
      success: res.success,
      remaining: res.remaining,
      reset: res.reset,
    };
  } catch (err) {
    console.warn("Upstash rate limit check failed, using memory fallback:", err);
    return rateLimit(identifier, limit, windowSeconds);
  }
}

/**
 * Endpoint-specific distributed rate limiting helpers
 */
export const RateLimiters = {
  // Login / Registration: 5 attempts per minute per IP + target
  auth: (ip: string, email?: string) =>
    rateLimitDistributed(`auth_${ip}_${email?.toLowerCase().trim() || "generic"}`, 5, 60),

  // MFA verification & setup: 5 attempts per minute
  mfa: (ip: string, userId: string) =>
    rateLimitDistributed(`mfa_${ip}_${userId}`, 5, 60),

  // Password reset requests: 3 attempts per 15 minutes
  passwordReset: (ip: string, email: string) =>
    rateLimitDistributed(`pwd_reset_${ip}_${email.toLowerCase().trim()}`, 3, 900),

  // Checkout order placement: 10 orders per 60 seconds
  checkout: (ip: string, userId?: string) =>
    rateLimitDistributed(`checkout_${userId || ip}`, 10, 60),

  // Coupon code validation (brute-force defense): 5 attempts per minute
  coupon: (ip: string, userId?: string) =>
    rateLimitDistributed(`coupon_${userId || ip}`, 5, 60),

  // Customer reviews: 3 reviews per minute
  reviews: (ip: string, userId?: string) =>
    rateLimitDistributed(`reviews_${userId || ip}`, 3, 60),

  // Contact form / Inquiries: 5 messages per 2 minutes
  contact: (ip: string) =>
    rateLimitDistributed(`contact_${ip}`, 5, 120),

  // File uploads: 15 uploads per minute
  upload: (ip: string) =>
    rateLimitDistributed(`upload_${ip}`, 15, 60),

  // Admin sensitive operations: 30 requests per minute
  admin: (adminId: string) =>
    rateLimitDistributed(`admin_${adminId}`, 30, 60),
};
