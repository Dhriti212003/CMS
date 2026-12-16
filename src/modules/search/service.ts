import { SEARCH_CONSTRAINTS } from "@/config/constants";
import { connectDB } from "@/lib/db";
import type { PaginationMeta } from "@/lib/response";
import { escapeRegex, parsePagination } from "@/lib/utils";
import { CategoryModel } from "@/modules/categories/model";
import { CollectionModel } from "@/modules/collections/model";
import { ArticleModel } from "@/modules/articles/model";
import { listPublicProducts, type SerializedProduct } from "@/modules/products/service";
import type { SerializedCategory } from "@/modules/categories/service";
import type { SerializedCollection } from "@/modules/collections/service";
import type { SerializedArticle } from "@/modules/articles/service";
import { listPublicArticles } from "@/modules/articles/service";

export interface GlobalSearchResults {
  query: string;
  products: SerializedProduct[];
  totalProducts: number;
  productPagination: PaginationMeta;
  categories: SerializedCategory[];
  collections: SerializedCollection[];
  articles: SerializedArticle[];
  totalResults: number;
}

export async function performGlobalSearch(params: {
  q?: string;
  page?: string | number;
  pageSize?: string | number;
}): Promise<GlobalSearchResults> {
  const rawQuery = (params.q ?? "")
    .trim()
    .slice(0, SEARCH_CONSTRAINTS.MAX_QUERY_LENGTH);

  if (!rawQuery) {
    return {
      query: "",
      products: [],
      totalProducts: 0,
      productPagination: {
        page: 1,
        pageSize: 12,
        totalRecords: 0,
        totalPages: 0,
        hasNextPage: false,
        hasPreviousPage: false,
      },
      categories: [],
      collections: [],
      articles: [],
      totalResults: 0,
    };
  }

  await connectDB();
  const safeRegex = escapeRegex(rawQuery);
  const { page, pageSize } = parsePagination(params.page, params.pageSize, 12);

  const [productRes, categoryDocs, collectionDocs, articleDocs] =
    await Promise.all([
      listPublicProducts({ search: rawQuery, page, pageSize }),
      CategoryModel.find({
        isActive: true,
        $or: [
          { name: { $regex: safeRegex, $options: "i" } },
          { description: { $regex: safeRegex, $options: "i" } },
        ],
      })
        .sort({ displayOrder: 1, name: 1 })
        .limit(8)
        .lean(),
      CollectionModel.find({
        status: "PUBLISHED",
        $or: [
          { title: { $regex: safeRegex, $options: "i" } },
          { description: { $regex: safeRegex, $options: "i" } },
        ],
      })
        .sort({ displayOrder: 1, publishedAt: -1 })
        .limit(8)
        .lean(),
      ArticleModel.find({
        status: "PUBLISHED",
        $or: [
          { title: { $regex: safeRegex, $options: "i" } },
          { excerpt: { $regex: safeRegex, $options: "i" } },
          { tags: { $regex: safeRegex, $options: "i" } },
        ],
      })
        .sort({ publishedAt: -1 })
        .limit(8)
        .select("_id")
        .lean(),
    ]);

  const categories: SerializedCategory[] = categoryDocs.map((c) => ({
    _id: c._id.toString(),
    name: c.name,
    slug: c.slug,
    description: c.description ?? "",
    imageId: c.imageId ? c.imageId.toString() : null,
    imageUrl: c.imageId ? `/api/media/${c.imageId.toString()}` : null,
    parentCategoryId: c.parentCategoryId ? c.parentCategoryId.toString() : null,
    displayOrder: c.displayOrder ?? 0,
    isActive: c.isActive,
    showInNavigation: c.showInNavigation,
    featured: c.featured,
    seo: { title: c.seo?.title ?? "", description: c.seo?.description ?? "" },
    createdBy: c.createdBy.toString(),
    updatedBy: c.updatedBy.toString(),
    createdAt: new Date(c.createdAt).toISOString(),
    updatedAt: new Date(c.updatedAt).toISOString(),
  }));

  const collections: SerializedCollection[] = collectionDocs.map((col) => ({
    _id: col._id.toString(),
    title: col.title,
    slug: col.slug,
    description: col.description ?? "",
    coverImageId: col.coverImageId ? col.coverImageId.toString() : null,
    coverImageUrl: col.coverImageId
      ? `/api/media/${col.coverImageId.toString()}`
      : null,
    productIds: (col.productIds || []).map((id) => id.toString()),
    productCount: (col.productIds || []).length,
    featured: col.featured,
    displayOrder: col.displayOrder ?? 0,
    status: col.status,
    seo: {
      title: col.seo?.title ?? "",
      description: col.seo?.description ?? "",
    },
    createdBy: col.createdBy.toString(),
    updatedBy: col.updatedBy.toString(),
    publishedAt: col.publishedAt ? new Date(col.publishedAt).toISOString() : null,
    version: col.version ?? 1,
    createdAt: new Date(col.createdAt).toISOString(),
    updatedAt: new Date(col.updatedAt).toISOString(),
  }));

  let articles: SerializedArticle[] = [];
  if (articleDocs.length > 0) {
    const matchedIds = new Set(articleDocs.map((a) => a._id.toString()));
    const { items } = await listPublicArticles({ pageSize: 30 });
    articles = items.filter((a) => matchedIds.has(a._id));
  }

  return {
    query: rawQuery,
    products: productRes.items,
    totalProducts: productRes.pagination.totalRecords,
    productPagination: productRes.pagination,
    categories,
    collections,
    articles,
    totalResults:
      productRes.pagination.totalRecords +
      categories.length +
      collections.length +
      articles.length,
  };
}
