import { NextRequest } from "next/server";
import { getProducts, ProductFilterParams } from "@/server/products";
import { successResponse, errorResponse } from "@/lib/api-response";
import { cacheRememberWithStatus } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const category = searchParams.get("category") || undefined;
    const collection = searchParams.get("collection") || undefined;
    const search = searchParams.get("search") || undefined;
    const minPrice = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined;
    const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined;
    const sortParam = searchParams.get("sort");
    const sort: ProductFilterParams["sort"] =
      sortParam === "popular" || sortParam === "price_asc" || sortParam === "price_desc" || sortParam === "newest"
        ? sortParam
        : "newest";
    const featured = searchParams.get("featured") === "true" ? true : undefined;
    const isNew = searchParams.get("isNew") === "true" ? true : undefined;
    const size = searchParams.get("size") || undefined;
    const color = searchParams.get("color") || undefined;
    const page = searchParams.get("page") ? Number(searchParams.get("page")) : 1;
    const limit = searchParams.get("limit") ? Math.min(Number(searchParams.get("limit")), 50) : 20;

    const cacheKey = `products:list:${category || "all"}:${collection || "all"}:${search || ""}:${minPrice || ""}:${maxPrice || ""}:${sort}:${featured ?? ""}:${isNew ?? ""}:${size || ""}:${color || ""}:${page}:${limit}`;

    // 3 minutes cache for dynamic product listings
    const { data: result, isCached } = await cacheRememberWithStatus(cacheKey, 180, async () => {
      return await getProducts({
        category,
        collection,
        search,
        minPrice,
        maxPrice,
        sort,
        featured,
        isNew,
        size,
        color,
        page,
        limit,
      });
    });

    return successResponse(result, 200, {
      "X-Cache": isCached ? "HIT" : "MISS",
      "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
    });
  } catch (err: unknown) {
    console.error("Products API error:", err);
    return errorResponse("Failed to fetch products.", 500);
  }
}
