import { cache } from "react";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { imageStorage } from "@/lib/storage/image-storage-service";

export interface ProductFilterParams {
  category?: string;
  collection?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: "newest" | "popular" | "price_asc" | "price_desc";
  featured?: boolean;
  isNew?: boolean;
  size?: string;
  color?: string;
  page?: number;
  limit?: number;
}

interface RawProductImage {
  id: string;
  imageUrl?: string | null;
  url: string;
  storageKey?: string | null;
  publicId?: string | null;
  altText?: string | null;
  alt?: string | null;
  isPrimary?: boolean;
  sortOrder?: number;
  position?: number;
}

function formatProductImage(img: RawProductImage, productName: string, fallbackIdx: number) {
  const rawUrl = img.imageUrl || img.url;
  const storageKey = img.storageKey || rawUrl;
  const publicId = img.publicId || undefined;

  return {
    id: img.id,
    url: rawUrl,
    thumbnailUrl: imageStorage.generateThumbnailUrl(storageKey, publicId, 300),
    mediumUrl: imageStorage.generateOptimizedUrl(storageKey, publicId, { width: 1000 }),
    largeUrl: imageStorage.generateOptimizedUrl(storageKey, publicId, { width: 1600 }),
    alt: img.altText || img.alt || productName,
    isPrimary: img.isPrimary ?? fallbackIdx === 0,
    order: img.sortOrder ?? img.position ?? fallbackIdx,
  };
}

export async function getProducts(params: ProductFilterParams = {}) {
  const {
    category,
    collection,
    search,
    minPrice,
    maxPrice,
    sort = "newest",
    featured,
    isNew,
    size,
    color,
    page = 1,
    limit = 20,
  } = params;

  const where: Prisma.ProductWhereInput = {
    isActive: true,
    deletedAt: null,
  };

  if (category) {
    where.category = { slug: category };
  }

  if (collection) {
    where.collection = { slug: collection };
  }

  if (featured !== undefined) {
    where.featured = featured;
  }

  if (isNew !== undefined) {
    where.isNew = isNew;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    where.price = {};
    if (minPrice !== undefined) where.price.gte = minPrice;
    if (maxPrice !== undefined) where.price.lte = maxPrice;
  }

  if (search) {
    where.OR = [
      { name: { contains: search } },
      { description: { contains: search } },
      { sku: { contains: search } },
    ];
  }

  if (size || color) {
    where.variants = {
      some: {
        ...(size ? { size } : {}),
        ...(color ? { color: { contains: color } } : {}),
        stock: { gt: 0 },
      },
    };
  }

  let orderBy: Prisma.ProductOrderByWithRelationInput = { createdAt: "desc" };
  if (sort === "price_asc") orderBy = { price: "asc" };
  if (sort === "price_desc") orderBy = { price: "desc" };
  if (sort === "popular") orderBy = { reviews: { _count: "desc" } };

  const skip = (page - 1) * limit;

  const [total, products] = await Promise.all([
    prisma.product.count({ where }),
    prisma.product.findMany({
      where,
      orderBy,
      skip,
      take: limit,
      select: {
        id: true,
        name: true,
        slug: true,
        price: true,
        compareAtPrice: true,
        brand: true,
        status: true,
        featured: true,
        isNew: true,
        createdAt: true,
        category: { select: { id: true, name: true, slug: true } },
        collection: { select: { id: true, name: true, slug: true } },
        images: {
          select: {
            id: true,
            imageUrl: true,
            storageKey: true,
            publicId: true,
            altText: true,
            isPrimary: true,
            sortOrder: true,
            url: true,
            alt: true,
            position: true,
          },
          orderBy: { sortOrder: "asc" },
        },
        variants: {
          select: { id: true, size: true, color: true, stock: true, price: true },
        },
        reviews: { select: { rating: true } },
      },
    }),
  ]);

  const items = products.map((p) => {
    const avgRating =
      p.reviews.length > 0
        ? p.reviews.reduce((acc, r) => acc + r.rating, 0) / p.reviews.length
        : 0;

    const colors = Array.from(new Set(p.variants.map((v) => v.color).filter(Boolean)));
    const sizes = Array.from(new Set(p.variants.map((v) => v.size).filter(Boolean)));
    const totalStock = p.variants.reduce((acc, v) => acc + v.stock, 0);

    return {
      ...p,
      comparePrice: p.compareAtPrice,
      images: p.images.map((img, idx) => formatProductImage(img, p.name, idx)),
      colors,
      sizes,
      stock: totalStock,
      badge: !totalStock ? "SOLD OUT" : p.isNew ? "NEW" : p.featured ? "BESTSELLER" : null,
      avgRating: Number(avgRating.toFixed(1)),
      reviewCount: p.reviews.length,
    };
  });

  return {
    products: items,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export const getProductBySlug = cache(async (slug: string) => {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      category: true,
      collection: true,
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { price: "asc" } },
      reviews: {
        where: { isApproved: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });

  if (!product || product.deletedAt) return null;

  const avgRating =
    product.reviews.length > 0
      ? product.reviews.reduce((acc, r) => acc + r.rating, 0) / product.reviews.length
      : 0;

  const colors = Array.from(new Set(product.variants.map((v) => v.color).filter(Boolean)));
  const sizes = Array.from(new Set(product.variants.map((v) => v.size).filter(Boolean)));
  const totalStock = product.variants.reduce((acc, v) => acc + v.stock, 0);

  return {
    ...product,
    comparePrice: product.compareAtPrice,
    images: product.images.map((img, idx) => formatProductImage(img, product.name, idx)),
    colors,
    sizes,
    stock: totalStock,
    badge: !totalStock ? "SOLD OUT" : product.isNew ? "NEW" : product.featured ? "BESTSELLER" : null,
    avgRating: Number(avgRating.toFixed(1)),
    reviewCount: product.reviews.length,
  };
});

