import { NextRequest } from "next/server";
import { getProducts } from "@/server/products";
import { successResponse, errorResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const category = searchParams.get("category") || undefined;
    const collection = searchParams.get("collection") || undefined;
    const search = searchParams.get("search") || undefined;
    const minPrice = searchParams.get("minPrice") ? Number(searchParams.get("minPrice")) : undefined;
    const maxPrice = searchParams.get("maxPrice") ? Number(searchParams.get("maxPrice")) : undefined;
    const sort = (searchParams.get("sort") as any) || "newest";
    const featured = searchParams.get("featured") === "true" ? true : undefined;
    const isNew = searchParams.get("isNew") === "true" ? true : undefined;
    const size = searchParams.get("size") || undefined;
    const color = searchParams.get("color") || undefined;
    const page = searchParams.get("page") ? Number(searchParams.get("page")) : 1;
    const limit = searchParams.get("limit") ? Number(searchParams.get("limit")) : 20;

    const result = await getProducts({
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

    return successResponse(result);
  } catch (err: any) {
    console.error("Products API error:", err);
    return errorResponse("Failed to fetch products.", 500);
  }
}
