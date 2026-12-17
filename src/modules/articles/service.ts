import mongoose from "mongoose";
import type { ContentStatus } from "@/config/constants";
import { connectDB } from "@/lib/db";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { revalidatePublicArticles } from "@/lib/cache";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/response";
import {
  extractHeadingsAndInjectIds,
  sanitizeArticleHtml,
  type TocHeading,
} from "@/lib/sanitize";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
  slugify,
} from "@/lib/utils";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { logActivity } from "@/modules/activity/service";
import { CategoryModel } from "@/modules/categories/model";
import { SiteSettingsModel } from "@/modules/settings/model";
import { UserModel } from "@/modules/users/model";
import { assertMediaPublishable } from "@/modules/media/service";
import { ArticleModel, type IArticle } from "./model";
import type { ArticlePayloadInput } from "./validation";

export interface SerializedArticle {
  _id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  renderedHtml: string;
  headings: TocHeading[];
  featuredImageId: string | null;
  featuredImageUrl: string | null;
  authorId: string;
  authorName: string;
  categoryId: string | null;
  categoryName: string | null;
  categorySlug: string | null;
  tags: string[];
  relatedProductIds: string[];
  relatedCollectionIds: string[];
  featured: boolean;
  status: ContentStatus;
  seo: { title: string; description: string };
  createdBy: string;
  updatedBy: string;
  publishedAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

async function hydrateArticles(
  docs: Array<IArticle | Record<string, unknown>>
): Promise<SerializedArticle[]> {
  if (docs.length === 0) return [];

  const userIds = new Set<string>();
  const catIds = new Set<string>();

  for (const raw of docs) {
    const d = raw as IArticle;
    if (d.authorId) userIds.add(d.authorId.toString());
    if (d.categoryId) catIds.add(d.categoryId.toString());
  }

  const [users, cats] = await Promise.all([
    UserModel.find({
      _id: { $in: Array.from(userIds).map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .select("name")
      .lean(),
    CategoryModel.find({
      _id: { $in: Array.from(catIds).map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .select("name slug")
      .lean(),
  ]);

  const userMap = new Map(users.map((u) => [u._id.toString(), u.name]));
  const catMap = new Map(cats.map((c) => [c._id.toString(), c]));

  return docs.map((raw) => {
    const d = raw as IArticle;
    const featuredImageId = d.featuredImageId ? d.featuredImageId.toString() : null;
    const cat = d.categoryId ? catMap.get(d.categoryId.toString()) : undefined;
    const sanitized = sanitizeArticleHtml(d.content ?? "");
    const { html: renderedHtml, headings } = extractHeadingsAndInjectIds(sanitized);

    return {
      _id: d._id.toString(),
      title: d.title,
      slug: d.slug,
      excerpt: d.excerpt,
      content: sanitized,
      renderedHtml,
      headings,
      featuredImageId,
      featuredImageUrl: featuredImageId ? `/api/media/${featuredImageId}` : null,
      authorId: d.authorId.toString(),
      authorName: userMap.get(d.authorId.toString()) ?? "Editorial Team",
      categoryId: d.categoryId ? d.categoryId.toString() : null,
      categoryName: cat?.name ?? null,
      categorySlug: cat?.slug ?? null,
      tags: d.tags ?? [],
      relatedProductIds: (d.relatedProductIds || []).map((id) => id.toString()),
      relatedCollectionIds: (d.relatedCollectionIds || []).map((id) =>
        id.toString()
      ),
      featured: Boolean(d.featured),
      status: d.status,
      seo: {
        title: d.seo?.title ?? "",
        description: d.seo?.description ?? "",
      },
      createdBy: d.createdBy.toString(),
      updatedBy: d.updatedBy.toString(),
      publishedAt: d.publishedAt ? new Date(d.publishedAt).toISOString() : null,
      version: d.version ?? 1,
      createdAt: new Date(d.createdAt).toISOString(),
      updatedAt: new Date(d.updatedAt).toISOString(),
    };
  });
}

export async function listAdminArticles(params: {
  search?: string;
  status?: string;
  page?: string | number;
  pageSize?: string | number;
}): Promise<{ items: SerializedArticle[]; pagination: PaginationMeta }> {
  await connectDB();
  const { page, pageSize, skip } = parsePagination(
    params.page,
    params.pageSize,
    15
  );

  const query: Record<string, unknown> = {};
  if (params.search?.trim()) {
    const safe = escapeRegex(params.search.trim());
    query.$or = [
      { title: { $regex: safe, $options: "i" } },
      { excerpt: { $regex: safe, $options: "i" } },
      { tags: { $regex: safe, $options: "i" } },
    ];
  }
  if (params.status && ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(params.status)) {
    query.status = params.status;
  }

  const [docs, total] = await Promise.all([
    ArticleModel.find(query)
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    ArticleModel.countDocuments(query),
  ]);

  return {
    items: await hydrateArticles(docs as unknown as IArticle[]),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function listPublicArticles(params: {
  categorySlug?: string;
  featuredOnly?: boolean;
  tag?: string;
  page?: string | number;
  pageSize?: string | number;
} = {}): Promise<{ items: SerializedArticle[]; pagination: PaginationMeta }> {
  await connectDB();
  const { page, pageSize, skip } = parsePagination(
    params.page,
    params.pageSize,
    9
  );

  const query: Record<string, unknown> = { status: "PUBLISHED" };
  if (params.featuredOnly) query.featured = true;
  if (params.tag?.trim()) {
    query.tags = { $regex: `^${escapeRegex(params.tag.trim())}$`, $options: "i" };
  }
  if (params.categorySlug?.trim()) {
    const cat = await CategoryModel.findOne({
      slug: params.categorySlug.toLowerCase().trim(),
      isActive: true,
    })
      .select("_id")
      .lean();
    if (!cat) {
      return {
        items: [],
        pagination: buildPaginationMeta(page, pageSize, 0),
      };
    }
    query.categoryId = cat._id;
  }

  const [docs, total] = await Promise.all([
    ArticleModel.find(query)
      .sort({ publishedAt: -1, createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    ArticleModel.countDocuments(query),
  ]);

  return {
    items: await hydrateArticles(docs as unknown as IArticle[]),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function getArticleById(id: string): Promise<SerializedArticle> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Article not found.");
  }
  await connectDB();
  const doc = await ArticleModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Article not found.");
  }
  const [serialized] = await hydrateArticles([doc as unknown as IArticle]);
  return serialized;
}

export async function getPublicArticleBySlug(
  slug: string
): Promise<SerializedArticle | null> {
  await connectDB();
  const doc = await ArticleModel.findOne({
    slug: slug.toLowerCase().trim(),
    status: "PUBLISHED",
  }).lean();
  if (!doc) return null;
  const [serialized] = await hydrateArticles([doc as unknown as IArticle]);
  return serialized;
}

function extractInlineMediaIds(content: string): string[] {
  const ids = new Set<string>();
  const regex = /\/api\/media\/([a-fA-F0-9]{24})/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(content)) !== null) {
    ids.add(match[1]);
  }
  return Array.from(ids);
}

async function assertArticleMediaPublishable(
  featuredImageId: string | mongoose.Types.ObjectId | null | undefined,
  content: string
): Promise<void> {
  await assertMediaPublishable(
    [featuredImageId ?? null, ...extractInlineMediaIds(content)],
    "Published article"
  );
}

export async function createArticle(
  input: ArticlePayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedArticle> {
  await connectDB();
  const resolvedSlug = slugify(input.slug || input.title);
  if (!resolvedSlug) {
    throw new ValidationError("Unable to derive a valid slug from article title.");
  }

  const existing = await ArticleModel.findOne({ slug: resolvedSlug }).lean();
  if (existing) {
    throw new ConflictError(`An article with slug "${resolvedSlug}" already exists.`);
  }

  const sanitizedContent = sanitizeArticleHtml(input.content);
  const status: ContentStatus = input.status ?? "DRAFT";
  if (status === "PUBLISHED") {
    await assertArticleMediaPublishable(
      input.featuredImageId,
      sanitizedContent
    );
  }

  const created = await ArticleModel.create({
    title: input.title,
    slug: resolvedSlug,
    excerpt: input.excerpt,
    content: sanitizedContent,
    featuredImageId: input.featuredImageId
      ? new mongoose.Types.ObjectId(input.featuredImageId)
      : null,
    authorId: new mongoose.Types.ObjectId(actor.id),
    categoryId: input.categoryId
      ? new mongoose.Types.ObjectId(input.categoryId)
      : null,
    tags: input.tags,
    relatedProductIds: input.relatedProductIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
    relatedCollectionIds: input.relatedCollectionIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    ),
    featured: input.featured,
    status,
    seo: input.seo,
    createdBy: new mongoose.Types.ObjectId(actor.id),
    updatedBy: new mongoose.Types.ObjectId(actor.id),
    publishedAt: status === "PUBLISHED" ? new Date() : null,
    version: 1,
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "CREATE_ARTICLE",
    resourceType: "ARTICLE",
    resourceId: created._id.toString(),
    description: `${actor.name} created article "${created.title}" (${status}).`,
  });

  revalidatePublicArticles(created.slug);
  return getArticleById(created._id.toString());
}

export async function updateArticle(
  id: string,
  input: ArticlePayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedArticle> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Article not found.");
  }
  await connectDB();
  const doc = await ArticleModel.findById(id);
  if (!doc) {
    throw new NotFoundError("Article not found.");
  }

  if (input.version !== undefined && doc.version !== input.version) {
    throw new ConflictError(
      "This article was modified by another administrator. Reload the latest version before saving."
    );
  }

  const nextSlug = slugify(input.slug || input.title);
  if (!nextSlug) {
    throw new ValidationError("Article slug cannot be empty.");
  }

  const collision = await ArticleModel.findOne({
    slug: nextSlug,
    _id: { $ne: doc._id },
  }).lean();
  if (collision) {
    throw new ConflictError(`Another article already uses slug "${nextSlug}".`);
  }

  const prevSlug = doc.slug;
  const nextStatus = input.status ?? doc.status;
  const sanitizedNextContent = sanitizeArticleHtml(input.content);
  if (nextStatus === "PUBLISHED") {
    await assertArticleMediaPublishable(
      input.featuredImageId,
      sanitizedNextContent
    );
  }

  doc.title = input.title;
  doc.slug = nextSlug;
  doc.excerpt = input.excerpt;
  doc.content = sanitizedNextContent;
  doc.featuredImageId = input.featuredImageId
    ? new mongoose.Types.ObjectId(input.featuredImageId)
    : null;
  doc.categoryId = input.categoryId
    ? new mongoose.Types.ObjectId(input.categoryId)
    : null;
  doc.tags = input.tags;
  doc.relatedProductIds = input.relatedProductIds.map(
    (pid) => new mongoose.Types.ObjectId(pid)
  );
  doc.relatedCollectionIds = input.relatedCollectionIds.map(
    (cid) => new mongoose.Types.ObjectId(cid)
  );
  doc.featured = input.featured;
  doc.status = nextStatus;
  if (nextStatus === "PUBLISHED" && !doc.publishedAt) {
    doc.publishedAt = new Date();
  }
  doc.seo = input.seo;
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;

  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_ARTICLE",
    resourceType: "ARTICLE",
    resourceId: id,
    description: `${actor.name} updated article "${doc.title}".`,
  });

  revalidatePublicArticles(prevSlug);
  revalidatePublicArticles(doc.slug);
  return getArticleById(id);
}

export async function transitionArticleStatus(
  id: string,
  targetStatus: ContentStatus,
  actor: AuthenticatedAdmin
): Promise<SerializedArticle> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Article not found.");
  }
  await connectDB();
  const doc = await ArticleModel.findById(id);
  if (!doc) {
    throw new NotFoundError("Article not found.");
  }

  if (targetStatus === "PUBLISHED") {
    await assertArticleMediaPublishable(doc.featuredImageId, doc.content);
    if (!doc.publishedAt) doc.publishedAt = new Date();
  }
  doc.status = targetStatus;
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: `${targetStatus}_ARTICLE`,
    resourceType: "ARTICLE",
    resourceId: id,
    description: `${actor.name} set article "${doc.title}" to ${targetStatus}.`,
  });

  revalidatePublicArticles(doc.slug);
  return getArticleById(id);
}

export async function deleteArticleSafely(
  id: string,
  actor: AuthenticatedAdmin
): Promise<void> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Article not found.");
  }
  await connectDB();
  const doc = await ArticleModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Article not found.");
  }

  const oid = new mongoose.Types.ObjectId(id);
  await Promise.all([
    SiteSettingsModel.updateMany(
      { "homepageSections.selectedArticleIds": oid },
      { $pull: { "homepageSections.$[].selectedArticleIds": oid } }
    ),
    ArticleModel.deleteOne({ _id: oid }),
  ]);

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "DELETE_ARTICLE",
    resourceType: "ARTICLE",
    resourceId: id,
    description: `${actor.name} permanently deleted article "${doc.title}".`,
  });

  revalidatePublicArticles(doc.slug);
}
