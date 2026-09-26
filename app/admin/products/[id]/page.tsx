import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { prisma } from "@/lib/prisma";
import EditProductClient from "./EditProductClient";

interface Props {
  params: { id: string };
}

export default async function AdminEditProductPage({ params }: Props) {
  const product = await prisma.product.findUnique({
    where: { id: params.id },
    include: {
      images: { orderBy: { position: "asc" } },
      variants: { orderBy: { size: "asc" } },
      category: true,
      collection: true,
    },
  });

  const categories = await prisma.category.findMany({ orderBy: { name: "asc" } });
  const collections = await prisma.collection.findMany({ orderBy: { name: "asc" } });

  if (!product) {
    return (
      <div className="py-20 text-center">
        <h2 className="text-xl font-serif text-[#2B1B14]">Product Not Found</h2>
        <Link href="/admin/products" className="text-xs uppercase font-bold text-[#6B4633] mt-4 inline-block underline">
          Return to Products
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <Link
        href="/admin/products"
        className="inline-flex items-center gap-2 text-xs font-semibold text-[#6B4633] hover:text-[#35221A]"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Products
      </Link>

      <EditProductClient
        initialProduct={JSON.parse(JSON.stringify(product))}
        categories={JSON.parse(JSON.stringify(categories))}
        collections={JSON.parse(JSON.stringify(collections))}
      />
    </div>
  );
}
