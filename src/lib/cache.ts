import { revalidatePath, revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/config/constants";

export function revalidatePublicProducts(slug?: string): void {
  try {
    revalidateTag(CACHE_TAGS.PRODUCTS);
    revalidatePath("/");
    revalidatePath("/products");
    revalidatePath("/search");
    revalidatePath("/sitemap.xml");
    if (slug) {
      revalidatePath(`/products/${slug}`);
    }
  } catch {
    // No-op when invoked outside Next.js request lifecycle (e.g. Vitest / CLI scripts)
  }
}

export function revalidatePublicCategories(slug?: string): void {
  try {
    revalidateTag(CACHE_TAGS.CATEGORIES);
    revalidatePath("/");
    revalidatePath("/categories");
    revalidatePath("/products");
    revalidatePath("/sitemap.xml");
    if (slug) {
      revalidatePath(`/categories/${slug}`);
    }
  } catch {
    // No-op outside Next.js request context
  }
}

export function revalidatePublicCollections(slug?: string): void {
  try {
    revalidateTag(CACHE_TAGS.COLLECTIONS);
    revalidatePath("/");
    revalidatePath("/collections");
    revalidatePath("/sitemap.xml");
    if (slug) {
      revalidatePath(`/collections/${slug}`);
    }
  } catch {
    // No-op outside Next.js request context
  }
}

export function revalidatePublicArticles(slug?: string): void {
  try {
    revalidateTag(CACHE_TAGS.ARTICLES);
    revalidatePath("/");
    revalidatePath("/blog");
    revalidatePath("/sitemap.xml");
    if (slug) {
      revalidatePath(`/blog/${slug}`);
    }
  } catch {
    // No-op outside Next.js request context
  }
}

export function revalidatePublicSettings(): void {
  try {
    revalidateTag(CACHE_TAGS.SETTINGS);
    revalidateTag(CACHE_TAGS.HOMEPAGE);
    revalidatePath("/", "layout");
  } catch {
    // No-op outside Next.js request context
  }
}
