import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ProductCard from "@/components/ProductCard";
import { ArrowLeft } from "lucide-react";

interface Props {
  params: { slug: string };
}

export async function generateMetadata({ params }: Props) {
  const collection = await prisma.collection.findUnique({
    where: { slug: params.slug },
  });
  if (!collection) return { title: "Collection Not Found | SIDZIL" };
  return {
    title: `${collection.name} Collection | SIDZIL — Wear Your Story`,
    description: collection.description || `Explore the ${collection.name} collection by SIDZIL.`,
  };
}

export default async function CollectionDetailPage({ params }: Props) {
  const collection = await prisma.collection.findUnique({
    where: { slug: params.slug },
    include: {
      products: {
        where: { isActive: true },
        include: {
          images: { orderBy: { position: "asc" } },
          category: true,
          variants: true,
        },
      },
    },
  });

  if (!collection) {
    notFound();
  }

  return (
    <div className="pt-24 pb-20 bg-[#FAF9F6] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Link
          href="/collections"
          className="inline-flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#6B4633] hover:text-[#35221A] mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> All Collections
        </Link>

        {/* Editorial Header */}
        <div className="relative aspect-[21/9] overflow-hidden mb-12 border border-[#D3C4AC] bg-[#E8DFD1]">
          <Image
            src={
              collection.image ||
              "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=1600&q=85"
            }
            alt={collection.name}
            fill
            priority
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2B1B14]/90 via-[#35221A]/50 to-transparent flex flex-col justify-end p-6 sm:p-12 text-[#FAF9F6]">
            <span className="text-xs font-mono tracking-widest text-[#E7D6C1] uppercase mb-1">
              EXCLUSIVE CAPSULE DROP
            </span>
            <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight mb-2">
              {collection.name}
            </h1>
            {collection.description && (
              <p className="text-xs sm:text-sm font-mono text-[#F7F0E6] max-w-xl leading-relaxed">
                {collection.description}
              </p>
            )}
          </div>
        </div>

        {/* Products Grid Header */}
        <div className="mb-6 flex items-center justify-between border-b border-[#D3C4AC] pb-4">
          <p className="text-xs font-mono text-[#8A7A68] uppercase tracking-wider">
            Showing {collection.products.length} {collection.products.length === 1 ? "Piece" : "Pieces"}
          </p>
        </div>

        {collection.products.length === 0 ? (
          <div className="py-20 text-center bg-[#F7F0E6] rounded-2xl border border-[#E7D6C1]">
            <h3 className="font-serif text-lg text-[#2B1B14]">Capsule Coming Soon</h3>
            <p className="text-sm text-[#6B4633] mt-1 mb-6">New drops are scheduled for this collection.</p>
            <Link
              href="/shop"
              className="px-6 py-2.5 rounded-full bg-[#4B2F23] text-white text-xs font-semibold uppercase tracking-wider"
            >
              Browse All Clothing
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {collection.products.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                name={product.name}
                slug={product.slug}
                price={product.price}
                compareAtPrice={product.compareAtPrice || undefined}
                images={product.images.map((img) => ({ url: img.url, alt: img.alt || product.name }))}
                categoryName={product.category?.name || "Apparel"}
                isNew={product.isNew}
                variants={product.variants.map((v) => ({
                  id: v.id,
                  size: v.size,
                  color: v.color,
                  stock: v.stock,
                }))}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
