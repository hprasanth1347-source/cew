import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getRedisClient, getUpstashClient } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  const timestamp = new Date().toISOString();
  let dbHealthy = false;
  let redisHealthy = false;

  // 1. Check Primary Database via Prisma
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbHealthy = true;
  } catch (err) {
    console.error("[HEALTH CHECK] Database ping failed:", err);
    dbHealthy = false;
  }

  // 2. Check Upstash REST or TCP Redis
  try {
    const upstash = getUpstashClient();
    const redis = getRedisClient();
    if (upstash) {
      await upstash.ping();
      redisHealthy = true;
    } else if (redis) {
      await redis.ping();
      redisHealthy = true;
    } else {
      // Redis is optional in fallback mode
      redisHealthy = true;
    }
  } catch (err) {
    console.warn("[HEALTH CHECK] Redis ping failed (using memory/fallback rate-limiter):", err);
    redisHealthy = false;
  }

  const allReady = dbHealthy;
  const statusCode = allReady ? 200 : 503;

  return NextResponse.json(
    {
      status: allReady ? "ready" : "unhealthy",
      timestamp,
      checks: {
        database: dbHealthy ? "connected" : "disconnected",
        cache: redisHealthy ? "connected" : "fallback_mode",
      },
    },
    { status: statusCode }
  );
}
