import { prisma } from "@/lib/prisma";
import { successResponse, errorResponse } from "@/lib/api-response";
import { cacheRememberWithStatus } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const { data: categories, isCached } = await cacheRememberWithStatus("categories:all", 1800, async () => {
      return await prisma.category.findMany({
        include: {
          _count: { select: { products: { where: { isActive: true } } } },
        },
        orderBy: { name: "asc" },
      });
    });

    return successResponse({ categories }, 200, {
      "X-Cache": isCached ? "HIT" : "MISS",
      "Cache-Control": "public, s-maxage=300, stale-while-revalidate=1800",
    });
  } catch (err: unknown) {
    console.error("Categories fetch error:", err);
    return errorResponse("Failed to fetch categories", 500);
  }
}
