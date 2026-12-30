import React from "react";
import Link from "next/link";
import Image from "next/image";
import { prisma } from "@/lib/prisma";
import { ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CollectionsPage() {
  let collections: Awaited<
    ReturnType<
      typeof prisma.collection.findMany<{
        include: { _count: { select: { products: { where: { isActive: true } } } } };
      }>
    >
  > = [];

  try {
    collections = await prisma.collection.findMany({
      include: {
        _count: { select: { products: { where: { isActive: true } } } },
      },
      orderBy: { name: "asc" },
    });
  } catch (err) {
    console.error("Failed to load collections:", err);
  }

  return (
    <div className="pt-24 pb-20 bg-[#FAF9F6] min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="py-8 sm:py-12 border-b border-[#E7D6C1] mb-10 text-center max-w-2xl mx-auto">
          <span className="text-xs font-bold tracking-[0.25em] text-[#6B4633] uppercase">
            CURATED CAPSULES
          </span>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#35221A] uppercase mt-2 mb-3">
            OUR COLLECTIONS
          </h1>
          <p className="text-sm text-[#4B2F23]">
            Distinct thematic releases crafted with unique textures, specialized dyeing processes,
            and tailored silhouettes.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {collections.map((col) => (
            <Link
              key={col.slug}
              href={`/shop?collection=${col.slug}`}
              className="group relative aspect-[4/5] rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-500 bg-[#E7D6C1] block"
            >
              <Image
                src={
                  col.image ||
                  "https://images.unsplash.com/photo-1509631179647-0177331693ae?auto=format&fit=crop&w=800&q=80"
                }
                alt={col.name}
                fill
                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                className="object-cover object-center transition-transform duration-700 ease-out group-hover:scale-108"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#2B1B14]/85 via-black/25 to-transparent" />

              <div className="absolute bottom-0 left-0 right-0 p-6 sm:p-8 text-[#FAF9F6] flex flex-col justify-end">
                <span className="text-xs font-mono tracking-widest text-[#E7D6C1] uppercase mb-1">
                  {col._count.products} PIECES
                </span>
                <h3 className="text-2xl font-bold font-serif uppercase tracking-wider mb-2">
                  {col.name}
                </h3>
                <p className="text-xs text-[#E7D6C1]/90 line-clamp-2 mb-4 leading-relaxed">
                  {col.description}
                </p>
                <div className="inline-flex items-center gap-2 text-xs font-bold tracking-widest uppercase text-[#FAF9F6] group-hover:text-[#E7D6C1] transition">
                  <span>DISCOVER CAPSULE</span>
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
