import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { cacheRemember } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const collections = await cacheRemember("collections:all", 1800, async () => {
      return await prisma.collection.findMany({
        include: {
          _count: { select: { products: { where: { isActive: true } } } },
        },
        orderBy: { name: "asc" },
      });
    });

    return successResponse({ collections });
  } catch (err: unknown) {
    console.error("Collections fetch error:", err);
    return errorResponse("Failed to fetch collections", 500);
  }
}
