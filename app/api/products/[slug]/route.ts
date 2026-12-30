import { NextRequest } from "next/server";
import { getProductBySlug } from "@/server/products";
import { successResponse, errorResponse } from "@/lib/api-response";
import { cacheRemember } from "@/lib/redis";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const cleanSlug = params.slug.trim().toLowerCase();

    // 10-minute cache for individual product page details
    const product = await cacheRemember(`products:slug:${cleanSlug}`, 600, async () => {
      return await getProductBySlug(cleanSlug);
    });

    if (!product) {
      return errorResponse("Product not found.", 404);
    }
    return successResponse({ product });
  } catch (err: unknown) {
    console.error("Product slug API error:", err);
    return errorResponse("Failed to fetch product.", 500);
  }
}
