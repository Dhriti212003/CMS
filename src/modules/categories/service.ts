import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { revalidatePublicCategories } from "@/lib/cache";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/response";
import {
  escapeRegex,
  isValidObjectId,
  parsePagination,
  slugify,
} from "@/lib/utils";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { logActivity } from "@/modules/activity/service";
import { ProductModel } from "@/modules/products/model";
import { ArticleModel } from "@/modules/articles/model";
import { assertMediaPublishable } from "@/modules/media/service";
import { CategoryModel, type ICategory } from "./model";
import type { CategoryPayloadInput } from "./validation";

export interface SerializedCategory {
  _id: string;
  name: string;
  slug: string;
  description: string;
  imageId: string | null;
  imageUrl: string | null;
  parentCategoryId: string | null;
  parentCategoryName?: string | null;
  displayOrder: number;
  isActive: boolean;
  showInNavigation: boolean;
  featured: boolean;
  seo: { title: string; description: string };
  createdBy: string;
  updatedBy: string;
  createdAt: string;
  updatedAt: string;
}

function serializeCategory(
  doc: ICategory | Record<string, unknown>,
  parentName?: string | null
): SerializedCategory {
  const d = doc as ICategory & { _id: mongoose.Types.ObjectId };
  const imageId = d.imageId ? d.imageId.toString() : null;
  return {
    _id: d._id.toString(),
    name: d.name,
    slug: d.slug,
    description: d.description ?? "",
    imageId,
    imageUrl: imageId ? `/api/media/${imageId}` : null,
    parentCategoryId: d.parentCategoryId ? d.parentCategoryId.toString() : null,
    ...(parentName !== undefined ? { parentCategoryName: parentName } : {}),
    displayOrder: d.displayOrder ?? 0,
    isActive: Boolean(d.isActive),
    showInNavigation: Boolean(d.showInNavigation),
    featured: Boolean(d.featured),
    seo: {
      title: d.seo?.title ?? "",
      description: d.seo?.description ?? "",
    },
    createdBy: d.createdBy.toString(),
    updatedBy: d.updatedBy.toString(),
    createdAt: new Date(d.createdAt).toISOString(),
    updatedAt: new Date(d.updatedAt).toISOString(),
  };
}

async function assertValidParentCategory(
  parentCategoryId: string | null | undefined,
  currentCategoryId?: string
): Promise<mongoose.Types.ObjectId | null> {
  if (!parentCategoryId) return null;
  if (!isValidObjectId(parentCategoryId)) {
    throw new ValidationError("Invalid parent category reference.");
  }
  if (currentCategoryId && parentCategoryId === currentCategoryId) {
    throw new ValidationError("A category cannot be its own parent.");
  }

  const parent = await CategoryModel.findById(parentCategoryId)
    .select("parentCategoryId")
    .lean();
  if (!parent) {
    throw new ValidationError("Selected parent category does not exist.");
  }

  // Walk ancestors to prevent circular parent relationships
  if (currentCategoryId) {
    let cursor: mongoose.Types.ObjectId | null = parent.parentCategoryId ?? null;
    let guard = 0;
    while (cursor && guard < 15) {
      if (cursor.toString() === currentCategoryId) {
        throw new ValidationError(
          "Circular category hierarchy detected. Choose a different parent category."
        );
      }
      const nextParent = await CategoryModel.findById(cursor)
        .select("parentCategoryId")
        .lean();
      cursor = nextParent?.parentCategoryId ?? null;
      guard += 1;
    }
  }

  return new mongoose.Types.ObjectId(parentCategoryId);
}

export async function listAdminCategories(params: {
  search?: string;
  isActive?: string;
  page?: string | number;
  pageSize?: string | number;
}): Promise<{ items: SerializedCategory[]; pagination: PaginationMeta }> {
  await connectDB();
  const { page, pageSize, skip } = parsePagination(
    params.page,
    params.pageSize,
    50
  );

  const query: Record<string, unknown> = {};
  if (params.search?.trim()) {
    const safe = escapeRegex(params.search.trim());
    query.$or = [
      { name: { $regex: safe, $options: "i" } },
      { slug: { $regex: safe, $options: "i" } },
    ];
  }
  if (params.isActive === "true") query.isActive = true;
  if (params.isActive === "false") query.isActive = false;

  const [docs, total, allCats] = await Promise.all([
    CategoryModel.find(query)
      .sort({ displayOrder: 1, name: 1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    CategoryModel.countDocuments(query),
    CategoryModel.find({}).select("_id name").lean(),
  ]);

  const nameMap = new Map<string, string>(
    allCats.map((c) => [c._id.toString(), c.name])
  );

  return {
    items: docs.map((d) =>
      serializeCategory(
        d as unknown as ICategory,
        d.parentCategoryId ? nameMap.get(d.parentCategoryId.toString()) ?? null : null
      )
    ),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function listActiveCategories(options?: {
  navigationOnly?: boolean;
  featuredOnly?: boolean;
}): Promise<SerializedCategory[]> {
  await connectDB();
  const query: Record<string, unknown> = { isActive: true };
  if (options?.navigationOnly) query.showInNavigation = true;
  if (options?.featuredOnly) query.featured = true;

  const docs = await CategoryModel.find(query)
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  return docs.map((d) => serializeCategory(d as unknown as ICategory));
}

export async function getCategoryById(id: string): Promise<SerializedCategory> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Category not found.");
  }
  await connectDB();
  const doc = await CategoryModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Category not found.");
  }
  return serializeCategory(doc as unknown as ICategory);
}

export async function getActiveCategoryBySlug(slug: string): Promise<{
  category: SerializedCategory;
  subcategories: SerializedCategory[];
} | null> {
  await connectDB();
  const doc = await CategoryModel.findOne({
    slug: slug.toLowerCase().trim(),
    isActive: true,
  }).lean();
  if (!doc) return null;

  const subDocs = await CategoryModel.find({
    parentCategoryId: doc._id,
    isActive: true,
  })
    .sort({ displayOrder: 1, name: 1 })
    .lean();

  return {
    category: serializeCategory(doc as unknown as ICategory),
    subcategories: subDocs.map((s) => serializeCategory(s as unknown as ICategory)),
  };
}

export async function createCategory(
  input: CategoryPayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedCategory> {
  await connectDB();
  const resolvedSlug = slugify(input.slug || input.name);
  if (!resolvedSlug) {
    throw new ValidationError("Unable to derive a valid slug from category name.");
  }

  const existing = await CategoryModel.findOne({ slug: resolvedSlug }).lean();
  if (existing) {
    throw new ConflictError(`A category with slug "${resolvedSlug}" already exists.`);
  }

  const parentOid = await assertValidParentCategory(input.parentCategoryId);
  if (input.isActive) {
    await assertMediaPublishable([input.imageId], "Active category");
  }

  const created = await CategoryModel.create({
    name: input.name,
    slug: resolvedSlug,
    description: input.description,
    imageId: input.imageId ? new mongoose.Types.ObjectId(input.imageId) : null,
    parentCategoryId: parentOid,
    displayOrder: input.displayOrder,
    isActive: input.isActive,
    showInNavigation: input.showInNavigation,
    featured: input.featured,
    seo: input.seo,
    createdBy: new mongoose.Types.ObjectId(actor.id),
    updatedBy: new mongoose.Types.ObjectId(actor.id),
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "CREATE_CATEGORY",
    resourceType: "CATEGORY",
    resourceId: created._id.toString(),
    description: `${actor.name} created category "${created.name}".`,
  });

  revalidatePublicCategories(created.slug);
  return serializeCategory(created);
}

export async function updateCategory(
  id: string,
  input: CategoryPayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedCategory> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Category not found.");
  }
  await connectDB();
  const doc = await CategoryModel.findById(id);
  if (!doc) {
    throw new NotFoundError("Category not found.");
  }

  const nextSlug = slugify(input.slug || input.name);
  if (!nextSlug) {
    throw new ValidationError("Category slug cannot be empty.");
  }

  const duplicate = await CategoryModel.findOne({
    slug: nextSlug,
    _id: { $ne: doc._id },
  }).lean();
  if (duplicate) {
    throw new ConflictError(`Another category already uses slug "${nextSlug}".`);
  }

  const parentOid = await assertValidParentCategory(input.parentCategoryId, id);
  if (input.isActive) {
    await assertMediaPublishable([input.imageId], "Active category");
  }
  const previousSlug = doc.slug;

  doc.name = input.name;
  doc.slug = nextSlug;
  doc.description = input.description;
  doc.imageId = input.imageId ? new mongoose.Types.ObjectId(input.imageId) : null;
  doc.parentCategoryId = parentOid;
  doc.displayOrder = input.displayOrder;
  doc.isActive = input.isActive;
  doc.showInNavigation = input.showInNavigation;
  doc.featured = input.featured;
  doc.seo = input.seo;
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);

  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_CATEGORY",
    resourceType: "CATEGORY",
    resourceId: id,
    description: `${actor.name} updated category "${doc.name}".`,
  });

  revalidatePublicCategories(previousSlug);
  revalidatePublicCategories(doc.slug);
  return serializeCategory(doc);
}

export async function deleteCategorySafely(
  id: string,
  actor: AuthenticatedAdmin,
  reassignToCategoryId?: string | null
): Promise<void> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Category not found.");
  }
  await connectDB();
  const doc = await CategoryModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Category not found.");
  }

  const oid = new mongoose.Types.ObjectId(id);
  const [childCount, productCount, articleCount] = await Promise.all([
    CategoryModel.countDocuments({ parentCategoryId: oid }),
    ProductModel.countDocuments({
      $or: [{ categoryId: oid }, { subcategoryId: oid }],
    }),
    ArticleModel.countDocuments({ categoryId: oid }),
  ]);

  if (childCount > 0) {
    throw new ConflictError(
      `Cannot delete "${doc.name}" because ${childCount} subcategory(ies) reference it. Reassign or remove child categories first.`,
      { childCount, productCount, articleCount }
    );
  }

  if (productCount > 0 || articleCount > 0) {
    if (!reassignToCategoryId) {
      throw new ConflictError(
        `Cannot delete "${doc.name}" because ${productCount} product(s) and ${articleCount} article(s) reference it. Select a replacement category to reassign them.`,
        { childCount, productCount, articleCount }
      );
    }

    if (!isValidObjectId(reassignToCategoryId) || reassignToCategoryId === id) {
      throw new ValidationError("Select a different valid category for reassignment.");
    }

    const target = await CategoryModel.findById(reassignToCategoryId).lean();
    if (!target) {
      throw new ValidationError("Reassignment target category does not exist.");
    }

    const targetOid = new mongoose.Types.ObjectId(reassignToCategoryId);
    await Promise.all([
      ProductModel.updateMany(
        { categoryId: oid },
        { $set: { categoryId: targetOid } }
      ),
      ProductModel.updateMany(
        { subcategoryId: oid },
        { $set: { subcategoryId: null } }
      ),
      ArticleModel.updateMany(
        { categoryId: oid },
        { $set: { categoryId: targetOid } }
      ),
    ]);
  }

  await CategoryModel.deleteOne({ _id: oid });

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "DELETE_CATEGORY",
    resourceType: "CATEGORY",
    resourceId: id,
    description: `${actor.name} deleted category "${doc.name}".`,
  });

  revalidatePublicCategories(doc.slug);
}
