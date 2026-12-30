import React from "react";
import { notFound } from "next/navigation";
import { getProductBySlug, getProducts } from "@/server/products";
import ProductDetailsClient from "./ProductDetailsClient";
import type { Metadata } from "next";

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const product = await getProductBySlug(params.slug);
  if (!product) return { title: "Product Not Found | SIDZIL" };

  return {
    title: `${product.name} — SIDZIL | Wear Your Story`,
    description: product.shortDescription || product.description.slice(0, 160),
    openGraph: {
      title: `${product.name} — SIDZIL`,
      description: product.description.slice(0, 160),
      images: product.images.map((img) => ({ url: img.url, alt: img.alt })),
    },
  };
}

// Enable Incremental Static Regeneration (ISR) with 60s revalidation
export const revalidate = 60;

export default async function ProductPage({
  params,
}: {
  params: { slug: string };
}) {
  const product = await getProductBySlug(params.slug);
  if (!product) notFound();

  // Fetch related products (e.g. from same category or newest)
  const relatedData = await getProducts({
    category: product.category?.slug,
    limit: 5,
  });

  const relatedProducts = relatedData.products
    .filter((p) => p.id !== product.id)
    .slice(0, 4);

  return (
    <div className="pt-20 bg-[#FAF9F6] min-h-screen">
      <ProductDetailsClient
        product={product as unknown as import("@/types/product").ProductItem}
        relatedProducts={relatedProducts as unknown as import("@/types/product").ProductItem[]}
      />
    </div>
  );
}
