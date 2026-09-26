import { NextRequest } from "next/server";
import { getProductBySlug } from "@/server/products";
import { successResponse, errorResponse } from "@/lib/api-response";

export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { slug: string } }
) {
  try {
    const product = await getProductBySlug(params.slug);
    if (!product) {
      return errorResponse("Product not found.", 404);
    }
    return successResponse({ product });
  } catch (err: unknown) {
    console.error("Product slug API error:", err);
    return errorResponse("Failed to fetch product.", 500);
  }
}
