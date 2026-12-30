import Redis from "ioredis";
import { Redis as UpstashRedis } from "@upstash/redis";
import { hasRealCredential } from "@/lib/storage/config-guard";

// Global cache storage fallback for environments without an active Redis instance
interface MemoryCacheItem {
  data: string;
  expiresAt: number;
}
const globalForCache = globalThis as unknown as {
  localMemoryCache?: Map<string, MemoryCacheItem>;
};
const localMemoryCache = globalForCache.localMemoryCache ?? new Map<string, MemoryCacheItem>();
if (process.env.NODE_ENV !== "production") {
  globalForCache.localMemoryCache = localMemoryCache;
}

// Lazy Singleton Redis client
let redisClient: Redis | null = null;
let redisInitialized = false;
let isRedisConnected = false;
let upstashClient: UpstashRedis | null = null;
let upstashInitialized = false;

export function getUpstashClient(): UpstashRedis | null {
  if (upstashInitialized) {
    return upstashClient;
  }

  upstashInitialized = true;
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (hasRealCredential(url) && hasRealCredential(token)) {
    upstashClient = new UpstashRedis({ url: url!.trim(), token: token!.trim() });
  }

  return upstashClient;
}

export function getRedisClient(): Redis | null {
  if (redisInitialized) {
    return redisClient;
  }

  redisInitialized = true;
  const redisUrl = process.env.REDIS_URL;

  if (!redisUrl) {
    return null;
  }

  try {
    const client = new Redis(redisUrl, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      enableOfflineQueue: false,
      retryStrategy(times) {
        if (times > 3) return null; // Stop retrying after 3 attempts to prevent CPU thrashing
        return Math.min(times * 500, 2000);
      },
    });

    client.on("connect", () => {
      isRedisConnected = true;
    });

    client.on("error", () => {
      isRedisConnected = false;
      // Do not crash server on Redis connection drop
    });

    client.connect().catch(() => {
      isRedisConnected = false;
    });

    redisClient = client;
    return client;
  } catch {
    isRedisConnected = false;
    return null;
  }
}

/**
 * Retrieve cached item by key (Checks Redis first, then in-memory fallback)
 */
export async function cacheGet<T>(key: string): Promise<T | null> {
  const upstash = getUpstashClient();

  if (upstash) {
    try {
      const data = await upstash.get<T>(key);
      isRedisConnected = true;
      return data ?? null;
    } catch {
      isRedisConnected = false;
    }
  }

  const client = getRedisClient();

  if (client && isRedisConnected) {
    try {
      const data = await client.get(key);
      if (data) {
        return JSON.parse(data) as T;
      }
      return null;
    } catch {
      // Fallback to local memory on Redis failure
    }
  }

  // In-memory fallback
  const now = Date.now();
  const item = localMemoryCache.get(key);
  if (!item) return null;

  if (now > item.expiresAt) {
    localMemoryCache.delete(key);
    return null;
  }

  try {
    return JSON.parse(item.data) as T;
  } catch {
    return null;
  }
}

/**
 * Store item in cache with Time-To-Live in seconds
 */
export async function cacheSet<T>(key: string, value: T, ttlSeconds: number = 300): Promise<void> {
  const serialized = JSON.stringify(value);
  const upstash = getUpstashClient();

  if (upstash) {
    try {
      await upstash.set(key, value, { ex: ttlSeconds });
      isRedisConnected = true;
      return;
    } catch {
      isRedisConnected = false;
    }
  }

  const client = getRedisClient();

  if (client && isRedisConnected) {
    try {
      await client.setex(key, ttlSeconds, serialized);
      return;
    } catch {
      // Fallback to memory
    }
  }

  // In-memory fallback
  localMemoryCache.set(key, {
    data: serialized,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

/**
 * Delete a single cached key
 */
export async function cacheDel(key: string): Promise<void> {
  localMemoryCache.delete(key);

  const upstash = getUpstashClient();
  if (upstash) {
    try {
      await upstash.del(key);
      isRedisConnected = true;
      return;
    } catch {
      isRedisConnected = false;
    }
  }

  const client = getRedisClient();
  if (client && isRedisConnected) {
    try {
      await client.del(key);
    } catch {
      // Fail safely
    }
  }
}

/**
 * Invalidate all keys matching a prefix or wildcard pattern (e.g. "products:*")
 */
export async function cacheDelPattern(pattern: string): Promise<void> {
  // Clear from local memory
  const regex = new RegExp(`^${pattern.replace(/\*/g, ".*")}$`);
  Array.from(localMemoryCache.keys()).forEach((k) => {
    if (regex.test(k)) {
      localMemoryCache.delete(k);
    }
  });

  const upstash = getUpstashClient();
  if (upstash) {
    try {
      const keys = await upstash.keys(pattern);
      if (keys.length > 0) {
        await upstash.del(...keys);
      }
      isRedisConnected = true;
      return;
    } catch {
      isRedisConnected = false;
    }
  }

  const client = getRedisClient();
  if (client && isRedisConnected) {
    try {
      const keys = await client.keys(pattern);
      if (keys.length > 0) {
        await client.del(...keys);
      }
    } catch {
      // Fail safely
    }
  }
}

/**
 * Cache-Aside Pattern:
 * Returns cached value if present; otherwise executes fetcher, caches result, and returns it.
 */
export async function cacheRemember<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const cached = await cacheGet<T>(key);
  if (cached !== null && cached !== undefined) {
    return cached;
  }

  const fresh = await fetcher();
  if (fresh !== null && fresh !== undefined) {
    await cacheSet<T>(key, fresh, ttlSeconds);
  }
  return fresh;
}

/**
 * Cache-aside with HIT/MISS status for response header propagation
 */
export async function cacheRememberWithStatus<T>(
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<{ data: T; isCached: boolean }> {
  const cached = await cacheGet<T>(key);
  if (cached !== null && cached !== undefined) {
    return { data: cached, isCached: true };
  }

  const fresh = await fetcher();
  if (fresh !== null && fresh !== undefined) {
    await cacheSet<T>(key, fresh, ttlSeconds);
  }
  return { data: fresh, isCached: false };
}

/**
 * High-Level Cache Invalidation Helpers
 */
export async function invalidateProductCache(slug?: string, id?: string) {
  await cacheDelPattern("products:list:*");
  if (slug) await cacheDel(`products:slug:${slug}`);
  if (id) await cacheDel(`products:id:${id}`);
}

export async function invalidateCategoryCache() {
  await cacheDel("categories:all");
  await cacheDelPattern("products:list:*");
}

export async function invalidateCollectionCache() {
  await cacheDel("collections:all");
  await cacheDelPattern("products:list:*");
}

export async function invalidateBrandSettingsCache() {
  await cacheDel("settings:brand");
}

export async function invalidateShippingSettingsCache() {
  await cacheDel("settings:shipping");
}

export async function invalidateCouponCache(code?: string) {
  if (code) {
    await cacheDel(`coupon:${code.trim().toUpperCase()}`);
  }
}

/**
 * Check if Redis is actively online
 */
export function isRedisActive(): boolean {
  return isRedisConnected;
}
