import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/config/env";
import { connectDB } from "@/lib/db";
import { ProductModel } from "@/modules/products/model";
import { CategoryModel } from "@/modules/categories/model";
import { CollectionModel } from "@/modules/collections/model";
import { ArticleModel } from "@/modules/articles/model";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();

  const staticRoutes: MetadataRoute.Sitemap = [
    "",
    "/products",
    "/categories",
    "/collections",
    "/blog",
    "/about",
    "/contact",
    "/privacy-policy",
    "/terms-and-conditions",
    "/affiliate-disclosure",
    "/methodology",
  ].map((path) => ({
    url: `${baseUrl}${path}`,
    changeFrequency: path === "" ? "daily" : "weekly",
    priority: path === "" ? 1.0 : 0.7,
  }));

  try {
    await connectDB();
    const activeCategories = await CategoryModel.find({ isActive: true })
      .select("_id slug updatedAt")
      .lean();
    const activeCategoryIds = activeCategories.map((c) => c._id);

    const [products, collections, articles] = await Promise.all([
      ProductModel.find({
        status: "PUBLISHED",
        categoryId: { $in: activeCategoryIds },
      })
        .select("slug updatedAt")
        .lean(),
      CollectionModel.find({ status: "PUBLISHED" })
        .select("slug updatedAt")
        .lean(),
      ArticleModel.find({ status: "PUBLISHED" })
        .select("slug updatedAt")
        .lean(),
    ]);

    return [
      ...staticRoutes,
      ...activeCategories.map((c) => ({
        url: `${baseUrl}/categories/${c.slug}`,
        lastModified: c.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...products.map((p) => ({
        url: `${baseUrl}/products/${p.slug}`,
        lastModified: p.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.9,
      })),
      ...collections.map((col) => ({
        url: `${baseUrl}/collections/${col.slug}`,
        lastModified: col.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
      ...articles.map((a) => ({
        url: `${baseUrl}/blog/${a.slug}`,
        lastModified: a.updatedAt,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
