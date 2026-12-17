import mongoose from "mongoose";
import type { ContentStatus } from "@/config/constants";
import { connectDB } from "@/lib/db";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { revalidatePublicCollections } from "@/lib/cache";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/response";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
  slugify,
} from "@/lib/utils";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { logActivity } from "@/modules/activity/service";
import { ArticleModel } from "@/modules/articles/model";
import { CategoryModel } from "@/modules/categories/model";
import { ProductModel } from "@/modules/products/model";
import { getPublicProductBySlug, type SerializedProduct } from "@/modules/products/service";
import { assertMediaPublishable } from "@/modules/media/service";
import { SiteSettingsModel } from "@/modules/settings/model";
import { CollectionModel, type ICollection } from "./model";
import type { CollectionPayloadInput } from "./validation";

export interface SerializedCollection {
  _id: string;
  title: string;
  slug: string;
  description: string;
  coverImageId: string | null;
  coverImageUrl: string | null;
  productIds: string[];
  productCount: number;
  featured: boolean;
  displayOrder: number;
  status: ContentStatus;
  seo: { title: string; description: string };
  createdBy: string;
  updatedBy: string;
  publishedAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

function serializeCollection(
  doc: ICollection | Record<string, unknown>
): SerializedCollection {
  const d = doc as ICollection;
  const coverImageId = d.coverImageId ? d.coverImageId.toString() : null;
  const productIds = (d.productIds || []).map((id) => id.toString());
  return {
    _id: d._id.toString(),
    title: d.title,
    slug: d.slug,
    description: d.description ?? "",
    coverImageId,
    coverImageUrl: coverImageId ? `/api/media/${coverImageId}` : null,
    productIds,
    productCount: productIds.length,
    featured: Boolean(d.featured),
    displayOrder: d.displayOrder ?? 0,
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
}

export async function listAdminCollections(params: {
  search?: string;
  status?: string;
  page?: string | number;
  pageSize?: string | number;
}): Promise<{ items: SerializedCollection[]; pagination: PaginationMeta }> {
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
      { description: { $regex: safe, $options: "i" } },
    ];
  }
  if (params.status && ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(params.status)) {
    query.status = params.status;
  }

  const [docs, total] = await Promise.all([
    CollectionModel.find(query)
      .sort({ displayOrder: 1, updatedAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    CollectionModel.countDocuments(query),
  ]);

  return {
    items: docs.map((d) => serializeCollection(d as unknown as ICollection)),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function listPublicCollections(params: {
  featuredOnly?: boolean;
  page?: string | number;
  pageSize?: string | number;
} = {}): Promise<{ items: SerializedCollection[]; pagination: PaginationMeta }> {
  await connectDB();
  const { page, pageSize, skip } = parsePagination(
    params.page,
    params.pageSize,
    12
  );

  const query: Record<string, unknown> = { status: "PUBLISHED" };
  if (params.featuredOnly) query.featured = true;

  const [docs, total] = await Promise.all([
    CollectionModel.find(query)
      .sort({ displayOrder: 1, publishedAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    CollectionModel.countDocuments(query),
  ]);

  return {
    items: docs.map((d) => serializeCollection(d as unknown as ICollection)),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function getCollectionById(id: string): Promise<SerializedCollection> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Collection not found.");
  }
  await connectDB();
  const doc = await CollectionModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Collection not found.");
  }
  return serializeCollection(doc as unknown as ICollection);
}

export async function getPublicCollectionBySlug(slug: string): Promise<{
  collection: SerializedCollection;
  products: SerializedProduct[];
} | null> {
  await connectDB();
  const doc = await CollectionModel.findOne({
    slug: slug.toLowerCase().trim(),
    status: "PUBLISHED",
  }).lean();
  if (!doc) return null;

  const activeCategoryIds = (
    await CategoryModel.find({ isActive: true }).select("_id").lean()
  ).map((c) => c._id);

  const orderedIds = doc.productIds.map((id) => id.toString());
  if (orderedIds.length === 0) {
    return {
      collection: serializeCollection(doc as unknown as ICollection),
      products: [],
    };
  }

  // Only expose PUBLISHED products whose primary category is active
  const publishedProds = await ProductModel.find({
    _id: { $in: doc.productIds },
    status: "PUBLISHED",
    categoryId: { $in: activeCategoryIds },
  })
    .select("slug")
    .lean();

  const slugById = new Map(
    publishedProds.map((p) => [p._id.toString(), p.slug])
  );

  const orderedSlugs = orderedIds
    .map((pid) => slugById.get(pid))
    .filter((s): s is string => Boolean(s));

  const hydrated = await Promise.all(
    orderedSlugs.map((s) => getPublicProductBySlug(s))
  );

  return {
    collection: serializeCollection(doc as unknown as ICollection),
    products: hydrated.filter((p): p is SerializedProduct => p !== null),
  };
}

export async function createCollection(
  input: CollectionPayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedCollection> {
  await connectDB();
  const resolvedSlug = slugify(input.slug || input.title);
  if (!resolvedSlug) {
    throw new ValidationError("Unable to derive a valid slug from collection title.");
  }

  const existing = await CollectionModel.findOne({ slug: resolvedSlug }).lean();
  if (existing) {
    throw new ConflictError(`A collection with slug "${resolvedSlug}" already exists.`);
  }

  const status: ContentStatus = input.status ?? "DRAFT";
  if (status === "PUBLISHED") {
    await assertMediaPublishable([input.coverImageId], "Published collection");
  }
  const created = await CollectionModel.create({
    title: input.title,
    slug: resolvedSlug,
    description: input.description,
    coverImageId: input.coverImageId
      ? new mongoose.Types.ObjectId(input.coverImageId)
      : null,
    productIds: input.productIds.map((id) => new mongoose.Types.ObjectId(id)),
    featured: input.featured,
    displayOrder: input.displayOrder,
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
    action: "CREATE_COLLECTION",
    resourceType: "COLLECTION",
    resourceId: created._id.toString(),
    description: `${actor.name} created collection "${created.title}" (${status}).`,
  });

  revalidatePublicCollections(created.slug);
  return serializeCollection(created);
}

export async function updateCollection(
  id: string,
  input: CollectionPayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedCollection> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Collection not found.");
  }
  await connectDB();
  const doc = await CollectionModel.findById(id);
  if (!doc) {
    throw new NotFoundError("Collection not found.");
  }

  if (input.version !== undefined && doc.version !== input.version) {
    throw new ConflictError(
      "This collection was modified by another administrator. Reload the latest version before saving."
    );
  }

  const nextSlug = slugify(input.slug || input.title);
  if (!nextSlug) {
    throw new ValidationError("Collection slug cannot be empty.");
  }

  const collision = await CollectionModel.findOne({
    slug: nextSlug,
    _id: { $ne: doc._id },
  }).lean();
  if (collision) {
    throw new ConflictError(`Another collection already uses slug "${nextSlug}".`);
  }

  const prevSlug = doc.slug;
  const nextStatus = input.status ?? doc.status;
  if (nextStatus === "PUBLISHED") {
    await assertMediaPublishable([input.coverImageId], "Published collection");
  }

  doc.title = input.title;
  doc.slug = nextSlug;
  doc.description = input.description;
  doc.coverImageId = input.coverImageId
    ? new mongoose.Types.ObjectId(input.coverImageId)
    : null;
  doc.productIds = input.productIds.map((p) => new mongoose.Types.ObjectId(p));
  doc.featured = input.featured;
  doc.displayOrder = input.displayOrder;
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
    action: "UPDATE_COLLECTION",
    resourceType: "COLLECTION",
    resourceId: id,
    description: `${actor.name} updated collection "${doc.title}".`,
  });

  revalidatePublicCollections(prevSlug);
  revalidatePublicCollections(doc.slug);
  return serializeCollection(doc);
}

export async function transitionCollectionStatus(
  id: string,
  targetStatus: ContentStatus,
  actor: AuthenticatedAdmin
): Promise<SerializedCollection> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Collection not found.");
  }
  await connectDB();
  const doc = await CollectionModel.findById(id);
  if (!doc) {
    throw new NotFoundError("Collection not found.");
  }

  if (targetStatus === "PUBLISHED") {
    await assertMediaPublishable([doc.coverImageId], "Published collection");
    if (!doc.publishedAt) doc.publishedAt = new Date();
  }
  doc.status = targetStatus;
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: `${targetStatus}_COLLECTION`,
    resourceType: "COLLECTION",
    resourceId: id,
    description: `${actor.name} set collection "${doc.title}" to ${targetStatus}.`,
  });

  revalidatePublicCollections(doc.slug);
  return serializeCollection(doc);
}

export async function deleteCollectionSafely(
  id: string,
  actor: AuthenticatedAdmin
): Promise<void> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Collection not found.");
  }
  await connectDB();
  const doc = await CollectionModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Collection not found.");
  }

  const oid = new mongoose.Types.ObjectId(id);
  await Promise.all([
    ArticleModel.updateMany(
      { relatedCollectionIds: oid },
      { $pull: { relatedCollectionIds: oid } }
    ),
    SiteSettingsModel.updateMany(
      { "homepageSections.selectedCollectionIds": oid },
      { $pull: { "homepageSections.$[].selectedCollectionIds": oid } }
    ),
    CollectionModel.deleteOne({ _id: oid }),
  ]);

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "DELETE_COLLECTION",
    resourceType: "COLLECTION",
    resourceId: id,
    description: `${actor.name} permanently deleted collection "${doc.title}".`,
  });

  revalidatePublicCollections(doc.slug);
}
