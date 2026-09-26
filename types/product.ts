export interface ProductImage {
  id?: string;
  url: string;
  alt?: string;
  position?: number;
  order?: number;
}

export interface ProductVariant {
  id: string;
  size: string;
  color: string;
  stock: number;
  price?: number;
  sku?: string;
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
}

export interface ProductCollection {
  id: string;
  name: string;
  slug: string;
  image?: string | null;
  description?: string | null;
}

export interface ProductReview {
  id?: string;
  rating: number;
  title: string;
  comment: string;
  userName?: string;
  createdAt?: string | Date;
}

export interface ProductItem {
  id: string;
  name: string;
  slug: string;
  sku: string;
  description: string;
  shortDescription?: string | null;
  price: number;
  compareAtPrice?: number | null;
  comparePrice?: number | null;
  material?: string | null;
  careInstructions?: string | null;
  isNew?: boolean;
  isActive?: boolean;
  featured?: boolean;
  images: ProductImage[];
  variants: ProductVariant[];
  colors?: string[];
  sizes?: string[];
  stock?: number;
  badge?: string | null;
  category?: ProductCategory | null;
  collection?: ProductCollection | null;
  reviews?: ProductReview[];
  avgRating: number;
  reviewCount: number;
}
