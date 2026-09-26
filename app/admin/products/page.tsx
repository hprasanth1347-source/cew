import React from "react";
import Link from "next/link";
import { Plus, Eye, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import AdminProductsClient from "./AdminProductsClient";

export const dynamic = "force-dynamic";

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: {
      category: true,
      collection: true,
      images: { take: 1 },
      variants: true,
      _count: { select: { reviews: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-serif uppercase tracking-wider text-[#35221A]">
            PRODUCTS & CATALOGUE
          </h1>
          <p className="text-xs text-[#6B4633] mt-0.5">
            Manage catalogue items, pricing, inventory variants, and active statuses.
          </p>
        </div>

        <Link
          href="/admin/products/new"
          className="px-4 py-2.5 bg-[#4B2F23] hover:bg-[#35221A] text-[#FFF9F1] text-xs font-bold uppercase tracking-wider rounded-lg transition shadow flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" /> Add New Product
        </Link>
      </div>

      <AdminProductsClient initialProducts={products as any} categories={categories} />
    </div>
  );
}
