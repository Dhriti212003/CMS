import mongoose from "mongoose";
import type { ContentStatus } from "@/config/constants";
import { connectDB } from "@/lib/db";
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from "@/lib/errors";
import { revalidatePublicProducts } from "@/lib/cache";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/response";
import {
  escapeRegex,
  isValidAmazonAffiliateUrl,
  isValidObjectId,
  parsePagination,
  slugify,
} from "@/lib/utils";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { logActivity } from "@/modules/activity/service";
import { CategoryModel } from "@/modules/categories/model";
import { CollectionModel } from "@/modules/collections/model";
import { ArticleModel } from "@/modules/articles/model";
import { MediaModel } from "@/modules/media/model";
import { assertMediaPublishable } from "@/modules/media/service";
import { SiteSettingsModel } from "@/modules/settings/model";
import { UserModel } from "@/modules/users/model";
import { ProductModel, type IProduct } from "./model";
import type { ProductPayloadInput } from "./validation";

export interface SerializedProduct {
  _id: string;
  name: string;
  slug: string;
  brand: string;
  productType: "GENERAL" | "BOOK";
  bookDetails: {
    author: string;
    genre: string;
    edition: string;
    isbn: string;
    readingPreferences: string;
  };
  sourceInformation: string;
  lastReviewedAt: string | null;
  shortDescription: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  categorySlug?: string;
  subcategoryId: string | null;
  subcategoryName?: string | null;
  tags: string[];
  mainImageId: string | null;
  mainImageUrl: string | null;
  mainImageAlt?: string;
  imageIds: string[];
  imageUrls: string[];
  recommendationReason: string;
  features: string[];
  benefits: string[];
  pros: string[];
  cons: string[];
  useCases: string[];
  targetAudience: string[];
  considerations: string[];
  affiliate: {
    url: string;
    isActive: boolean;
    updatedAt: string | null;
  };
  featured: boolean;
  trending: boolean;
  showOnHomepage: boolean;
  displayOrder: number;
  status: ContentStatus;
  seo: {
    title: string;
    description: string;
    socialImageId: string | null;
  };
  createdBy: string;
  createdByName?: string;
  updatedBy: string;
  updatedByName?: string;
  publishedAt: string | null;
  version: number;
  createdAt: string;
  updatedAt: string;
}

function parseOptionalDate(value?: string | null): Date | null {
  if (!value || !value.trim()) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function assertAffiliateActivationAllowed(requested: boolean): Promise<void> {
  if (!requested) return;
  const settings = await SiteSettingsModel.findOne({ key: "default" })
    .select("affiliateSettings.amazonProgramStatus")
    .lean();
  if (settings?.affiliateSettings?.amazonProgramStatus !== "ENROLLED") {
    throw new ValidationError(
      "Affiliate links cannot be activated until the site settings record the Amazon Associates programme as enrolled/approved."
    );
  }
}

async function hydrateProductList(
  docs: Array<IProduct | Record<string, unknown>>
): Promise<SerializedProduct[]> {
  if (docs.length === 0) return [];

  const categoryIds = new Set<string>();
  const userIds = new Set<string>();
  const mediaIds = new Set<string>();

  for (const raw of docs) {
    const d = raw as IProduct;
    if (d.categoryId) categoryIds.add(d.categoryId.toString());
    if (d.subcategoryId) categoryIds.add(d.subcategoryId.toString());
    if (d.createdBy) userIds.add(d.createdBy.toString());
    if (d.updatedBy) userIds.add(d.updatedBy.toString());
    if (d.mainImageId) mediaIds.add(d.mainImageId.toString());
  }

  const [cats, users, medias] = await Promise.all([
    CategoryModel.find({
      _id: { $in: Array.from(categoryIds).map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .select("name slug")
      .lean(),
    UserModel.find({
      _id: { $in: Array.from(userIds).map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .select("name")
      .lean(),
    MediaModel.find({
      _id: { $in: Array.from(mediaIds).map((id) => new mongoose.Types.ObjectId(id)) },
    })
      .select("altText")
      .lean(),
  ]);

  const catMap = new Map(cats.map((c) => [c._id.toString(), c]));
  const userMap = new Map(users.map((u) => [u._id.toString(), u.name]));
  const mediaAltMap = new Map(medias.map((m) => [m._id.toString(), m.altText]));

  return docs.map((raw) => {
    const d = raw as IProduct;
    const cat = d.categoryId ? catMap.get(d.categoryId.toString()) : undefined;
    const subcat = d.subcategoryId
      ? catMap.get(d.subcategoryId.toString())
      : undefined;
    const mainImageId = d.mainImageId ? d.mainImageId.toString() : null;
    const imageIds = (d.imageIds || []).map((id) => id.toString());

    return {
      _id: d._id.toString(),
      name: d.name,
      slug: d.slug,
      brand: d.brand ?? "",
      productType: d.productType ?? "GENERAL",
      bookDetails: {
        author: d.bookDetails?.author ?? "",
        genre: d.bookDetails?.genre ?? "",
        edition: d.bookDetails?.edition ?? "",
        isbn: d.bookDetails?.isbn ?? "",
        readingPreferences: d.bookDetails?.readingPreferences ?? "",
      },
      sourceInformation: d.sourceInformation ?? "",
      lastReviewedAt: d.lastReviewedAt
        ? new Date(d.lastReviewedAt).toISOString()
        : null,
      shortDescription: d.shortDescription,
      description: d.description,
      categoryId: d.categoryId.toString(),
      categoryName: cat?.name ?? "Uncategorized",
      categorySlug: cat?.slug ?? "",
      subcategoryId: d.subcategoryId ? d.subcategoryId.toString() : null,
      subcategoryName: subcat?.name ?? null,
      tags: d.tags ?? [],
      mainImageId,
      mainImageUrl: mainImageId ? `/api/media/${mainImageId}` : null,
      mainImageAlt: mainImageId ? mediaAltMap.get(mainImageId) || d.name : d.name,
      imageIds,
      imageUrls: imageIds.map((id) => `/api/media/${id}`),
      recommendationReason: d.recommendationReason ?? "",
      features: d.features ?? [],
      benefits: d.benefits ?? [],
      pros: d.pros ?? [],
      cons: d.cons ?? [],
      useCases: d.useCases ?? [],
      targetAudience: d.targetAudience ?? [],
      considerations: d.considerations ?? [],
      affiliate: {
        url: d.affiliate?.url ?? "",
        isActive: Boolean(d.affiliate?.isActive),
        updatedAt: d.affiliate?.updatedAt
          ? new Date(d.affiliate.updatedAt).toISOString()
          : null,
      },
      featured: Boolean(d.featured),
      trending: Boolean(d.trending),
      showOnHomepage: Boolean(d.showOnHomepage),
      displayOrder: d.displayOrder ?? 0,
      status: d.status,
      seo: {
        title: d.seo?.title ?? "",
        description: d.seo?.description ?? "",
        socialImageId: d.seo?.socialImageId
          ? d.seo.socialImageId.toString()
          : null,
      },
      createdBy: d.createdBy.toString(),
      createdByName: userMap.get(d.createdBy.toString()) ?? "Admin",
      updatedBy: d.updatedBy.toString(),
      updatedByName: userMap.get(d.updatedBy.toString()) ?? "Admin",
      publishedAt: d.publishedAt ? new Date(d.publishedAt).toISOString() : null,
      version: d.version ?? 1,
      createdAt: new Date(d.createdAt).toISOString(),
      updatedAt: new Date(d.updatedAt).toISOString(),
    };
  });
}

export interface ProductPublishRequirementsInput {
  name: string;
  slug: string;
  productType?: "GENERAL" | "BOOK";
  bookDetails?: {
    author: string;
    genre: string;
    edition: string;
    isbn: string;
    readingPreferences: string;
  };
  sourceInformation?: string;
  lastReviewedAt?: Date | string | null;
  shortDescription: string;
  description: string;
  recommendationReason: string;
  features: string[];
  pros: string[];
  cons: string[];
  useCases: string[];
  targetAudience: string[];
  considerations: string[];
}

export function getProductPublishReadinessIssues(
  product: ProductPublishRequirementsInput
): string[] {
  const issues: string[] = [];
  if (!product.name || product.name.trim().length < 2) {
    issues.push("a valid product name");
  }
  if (!product.slug) issues.push("a unique slug");
  if (!product.shortDescription || product.shortDescription.trim().length < 30) {
    issues.push("a meaningful summary (at least 30 characters)");
  }
  if (!product.description || product.description.trim().length < 80) {
    issues.push("an original overview (at least 80 characters)");
  }
  if (
    !product.recommendationReason ||
    product.recommendationReason.trim().length < 40
  ) {
    issues.push("a clear, original recommendation explanation (at least 40 characters)");
  }
  if (!product.features?.length) issues.push("at least one key feature");
  if (!product.pros?.length) issues.push("at least one genuine strength");
  if (!product.cons?.length) issues.push("at least one honest limitation");
  if (!product.useCases?.length) issues.push("at least one best use case");
  if (!product.targetAudience?.length) issues.push("at least one target reader");
  if (!product.considerations?.length) {
    issues.push("at least one thing to consider before buying");
  }
  if (!product.sourceInformation || product.sourceInformation.trim().length < 10) {
    issues.push("an explanation of the information source / basis");
  }
  if (!product.lastReviewedAt || Number.isNaN(new Date(product.lastReviewedAt).getTime())) {
    issues.push("a last reviewed date");
  }
  if (product.productType === "BOOK") {
    const book = product.bookDetails;
    if (!book?.author || book.author.trim().length < 2) {
      issues.push("the book author");
    }
    if (!book?.genre || book.genre.trim().length < 2) {
      issues.push("the book genre");
    }
    if (!book?.readingPreferences || book.readingPreferences.trim().length < 20) {
      issues.push("useful reading preferences / suitability notes");
    }
  }
  return issues;
}

async function assertProductPublishRequirements(product: {
  name: string;
  slug: string;
  categoryId: mongoose.Types.ObjectId | string;
  mainImageId: mongoose.Types.ObjectId | string | null;
  imageIds?: Array<mongoose.Types.ObjectId | string>;
  seo?: { socialImageId?: mongoose.Types.ObjectId | string | null };
} & ProductPublishRequirementsInput): Promise<void> {
  const issues = getProductPublishReadinessIssues(product);
  if (issues.length > 0) {
    throw new ValidationError(
      `Product cannot be published until it includes: ${issues.join(", ")}.`
    );
  }
  if (!product.mainImageId) {
    throw new ValidationError("A main product image is required before publishing.");
  }
  const cat = await CategoryModel.findById(product.categoryId).lean();
  if (!cat) {
    throw new ValidationError("A valid category is required before publishing.");
  }
  await assertMediaPublishable(
    [
      product.mainImageId,
      ...(product.imageIds ?? []),
      product.seo?.socialImageId ?? null,
    ],
    "Product"
  );
  // Affiliate URL is explicitly optional and NOT required to publish.
}

export async function listAdminProducts(params: {
  search?: string;
  categoryId?: string;
  status?: string;
  affiliateStatus?: string;
  sort?: string;
  page?: string | number;
  pageSize?: string | number;
}): Promise<{ items: SerializedProduct[]; pagination: PaginationMeta }> {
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
      { name: { $regex: safe, $options: "i" } },
      { brand: { $regex: safe, $options: "i" } },
      { tags: { $regex: safe, $options: "i" } },
    ];
  }
  if (params.categoryId && isValidObjectId(params.categoryId)) {
    query.categoryId = new mongoose.Types.ObjectId(params.categoryId);
  }
  if (params.status && ["DRAFT", "PUBLISHED", "ARCHIVED"].includes(params.status)) {
    query.status = params.status;
  }
  if (params.affiliateStatus === "with_link") {
    query["affiliate.url"] = { $ne: "" };
  } else if (params.affiliateStatus === "without_link") {
    query["affiliate.url"] = "";
  } else if (params.affiliateStatus === "active") {
    query["affiliate.url"] = { $ne: "" };
    query["affiliate.isActive"] = true;
  } else if (params.affiliateStatus === "inactive") {
    query["affiliate.isActive"] = false;
  }

  let sortStage: Record<string, 1 | -1> = { updatedAt: -1 };
  if (params.sort === "oldest") sortStage = { createdAt: 1 };
  if (params.sort === "az") sortStage = { name: 1 };
  if (params.sort === "za") sortStage = { name: -1 };
  if (params.sort === "featured") sortStage = { featured: -1, displayOrder: 1 };

  const [docs, total] = await Promise.all([
    ProductModel.find(query).sort(sortStage).skip(skip).limit(pageSize).lean(),
    ProductModel.countDocuments(query),
  ]);

  return {
    items: await hydrateProductList(docs as unknown as IProduct[]),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function listPublicProducts(params: {
  search?: string;
  categorySlug?: string;
  subcategorySlug?: string;
  collectionSlug?: string;
  tag?: string;
  featuredOnly?: boolean;
  trendingOnly?: boolean;
  sort?: string;
  page?: string | number;
  pageSize?: string | number;
}): Promise<{ items: SerializedProduct[]; pagination: PaginationMeta }> {
  await connectDB();
  const { page, pageSize, skip } = parsePagination(
    params.page,
    params.pageSize,
    12
  );

  // Only expose products belonging to active categories
  const activeCategories = await CategoryModel.find({ isActive: true })
    .select("_id slug")
    .lean();
  const activeCategoryIds = activeCategories.map((c) => c._id);

  const query: Record<string, unknown> = {
    status: "PUBLISHED",
    categoryId: { $in: activeCategoryIds },
  };

  if (params.categorySlug) {
    const cat = activeCategories.find(
      (c) => c.slug === params.categorySlug!.toLowerCase().trim()
    );
    if (!cat) {
      return {
        items: [],
        pagination: buildPaginationMeta(page, pageSize, 0),
      };
    }
    const childCats = await CategoryModel.find({
      parentCategoryId: cat._id,
      isActive: true,
    })
      .select("_id")
      .lean();
    const matchingCatIds = [cat._id, ...childCats.map((c) => c._id)];
    query.$and = [
      {
        $or: [
          { categoryId: { $in: matchingCatIds } },
          { subcategoryId: { $in: matchingCatIds } },
        ],
      },
    ];
  }

  if (params.subcategorySlug) {
    const sub = activeCategories.find(
      (c) => c.slug === params.subcategorySlug!.toLowerCase().trim()
    );
    if (!sub) {
      return {
        items: [],
        pagination: buildPaginationMeta(page, pageSize, 0),
      };
    }
    query.subcategoryId = sub._id;
  }

  if (params.collectionSlug) {
    const col = await CollectionModel.findOne({
      slug: params.collectionSlug.toLowerCase().trim(),
      status: "PUBLISHED",
    })
      .select("productIds")
      .lean();
    if (!col || col.productIds.length === 0) {
      return {
        items: [],
        pagination: buildPaginationMeta(page, pageSize, 0),
      };
    }
    query._id = { $in: col.productIds };
  }

  if (params.tag?.trim()) {
    query.tags = {
      $regex: `^${escapeRegex(params.tag.trim())}$`,
      $options: "i",
    };
  }

  if (params.featuredOnly) query.featured = true;
  if (params.trendingOnly) query.trending = true;

  if (params.search?.trim()) {
    const safe = escapeRegex(params.search.trim().slice(0, 100));
    const searchClause = {
      $or: [
        { name: { $regex: safe, $options: "i" } },
        { shortDescription: { $regex: safe, $options: "i" } },
        { tags: { $regex: safe, $options: "i" } },
      ],
    };
    if (Array.isArray(query.$and)) {
      (query.$and as unknown[]).push(searchClause);
    } else {
      query.$and = [searchClause];
    }
  }

  let sortStage: Record<string, 1 | -1> = { publishedAt: -1, createdAt: -1 };
  if (params.sort === "oldest") sortStage = { publishedAt: 1, createdAt: 1 };
  if (params.sort === "az") sortStage = { name: 1 };
  if (params.sort === "za") sortStage = { name: -1 };
  if (params.sort === "featured") {
    sortStage = { featured: -1, displayOrder: 1, publishedAt: -1 };
  }

  const [docs, total] = await Promise.all([
    ProductModel.find(query).sort(sortStage).skip(skip).limit(pageSize).lean(),
    ProductModel.countDocuments(query),
  ]);

  return {
    items: await hydrateProductList(docs as unknown as IProduct[]),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function getProductById(id: string): Promise<SerializedProduct> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Product not found.");
  }
  await connectDB();
  const doc = await ProductModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Product not found.");
  }
  const [serialized] = await hydrateProductList([doc as unknown as IProduct]);
  return serialized;
}

export async function getPublicProductBySlug(
  slug: string
): Promise<SerializedProduct | null> {
  await connectDB();
  const doc = await ProductModel.findOne({
    slug: slug.toLowerCase().trim(),
    status: "PUBLISHED",
  }).lean();
  if (!doc) return null;

  // Consistent visibility rule: if primary category is inactive, hide product
  const cat = await CategoryModel.findOne({
    _id: doc.categoryId,
    isActive: true,
  })
    .select("_id")
    .lean();
  if (!cat) return null;

  const [serialized] = await hydrateProductList([doc as unknown as IProduct]);
  return serialized;
}

export async function createProduct(
  input: ProductPayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedProduct> {
  await connectDB();
  const resolvedSlug = slugify(input.slug || input.name);
  if (!resolvedSlug) {
    throw new ValidationError("Unable to derive a valid slug from product name.");
  }

  const existing = await ProductModel.findOne({ slug: resolvedSlug }).lean();
  if (existing) {
    throw new ConflictError(`A product with slug "${resolvedSlug}" already exists.`);
  }

  const category = await CategoryModel.findById(input.categoryId).lean();
  if (!category) {
    throw new ValidationError("Selected category does not exist.");
  }

  const status: ContentStatus = input.status ?? "DRAFT";
  if (status === "PUBLISHED") {
    await assertProductPublishRequirements({
      name: input.name,
      slug: resolvedSlug,
      categoryId: input.categoryId,
      mainImageId: input.mainImageId ?? null,
      imageIds: input.imageIds,
      seo: { socialImageId: input.seo?.socialImageId ?? null },
      productType: input.productType,
      bookDetails: input.bookDetails,
      sourceInformation: input.sourceInformation,
      lastReviewedAt: parseOptionalDate(input.lastReviewedAt),
      shortDescription: input.shortDescription,
      description: input.description,
      recommendationReason: input.recommendationReason,
      features: input.features,
      pros: input.pros,
      cons: input.cons,
      useCases: input.useCases,
      targetAudience: input.targetAudience,
      considerations: input.considerations,
    });
  }

  const affiliateUrl = input.affiliate?.url?.trim() ?? "";
  if (affiliateUrl && !isValidAmazonAffiliateUrl(affiliateUrl)) {
    throw new ValidationError("Affiliate URL must be a valid HTTPS Amazon URL.");
  }
  await assertAffiliateActivationAllowed(
    Boolean(affiliateUrl && input.affiliate?.isActive)
  );

  const created = await ProductModel.create({
    name: input.name,
    slug: resolvedSlug,
    brand: input.brand,
    productType: input.productType,
    bookDetails: input.bookDetails,
    sourceInformation: input.sourceInformation,
    lastReviewedAt: parseOptionalDate(input.lastReviewedAt),
    shortDescription: input.shortDescription,
    description: input.description,
    categoryId: new mongoose.Types.ObjectId(input.categoryId),
    subcategoryId: input.subcategoryId
      ? new mongoose.Types.ObjectId(input.subcategoryId)
      : null,
    tags: input.tags,
    mainImageId: input.mainImageId
      ? new mongoose.Types.ObjectId(input.mainImageId)
      : null,
    imageIds: input.imageIds.map((id) => new mongoose.Types.ObjectId(id)),
    recommendationReason: input.recommendationReason,
    features: input.features,
    benefits: input.benefits,
    pros: input.pros,
    cons: input.cons,
    useCases: input.useCases,
    targetAudience: input.targetAudience,
    considerations: input.considerations,
    affiliate: {
      url: affiliateUrl,
      isActive: Boolean(affiliateUrl && input.affiliate?.isActive),
      updatedAt: affiliateUrl ? new Date() : null,
    },
    featured: input.featured,
    trending: input.trending,
    showOnHomepage: input.showOnHomepage,
    displayOrder: input.displayOrder,
    status,
    seo: {
      title: input.seo.title,
      description: input.seo.description,
      socialImageId: input.seo.socialImageId
        ? new mongoose.Types.ObjectId(input.seo.socialImageId)
        : null,
    },
    createdBy: new mongoose.Types.ObjectId(actor.id),
    updatedBy: new mongoose.Types.ObjectId(actor.id),
    publishedAt: status === "PUBLISHED" ? new Date() : null,
    version: 1,
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: status === "PUBLISHED" ? "CREATE_AND_PUBLISH_PRODUCT" : "CREATE_PRODUCT",
    resourceType: "PRODUCT",
    resourceId: created._id.toString(),
    description: `${actor.name} created product "${created.name}" (${status}).`,
  });

  revalidatePublicProducts(created.slug);
  return getProductById(created._id.toString());
}

export async function updateProduct(
  id: string,
  input: ProductPayloadInput,
  actor: AuthenticatedAdmin
): Promise<SerializedProduct> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Product not found.");
  }
  await connectDB();

  const existing = await ProductModel.findById(id);
  if (!existing) {
    throw new NotFoundError("Product not found.");
  }

  // Optimistic concurrency control
  if (input.version !== undefined && existing.version !== input.version) {
    throw new ConflictError(
      "This product was modified by another administrator after you opened it. Reload the latest version before saving.",
      { currentVersion: existing.version, submittedVersion: input.version }
    );
  }

  const nextSlug = slugify(input.slug || input.name);
  if (!nextSlug) {
    throw new ValidationError("Product slug cannot be empty.");
  }

  const slugCollision = await ProductModel.findOne({
    slug: nextSlug,
    _id: { $ne: existing._id },
  }).lean();
  if (slugCollision) {
    throw new ConflictError(`Another product already uses slug "${nextSlug}".`);
  }

  const nextStatus = input.status ?? existing.status;
  if (nextStatus === "PUBLISHED") {
    await assertProductPublishRequirements({
      name: input.name,
      slug: nextSlug,
      categoryId: input.categoryId,
      mainImageId: input.mainImageId ?? null,
      imageIds: input.imageIds,
      seo: { socialImageId: input.seo?.socialImageId ?? null },
      productType: input.productType,
      bookDetails: input.bookDetails,
      sourceInformation: input.sourceInformation,
      lastReviewedAt: parseOptionalDate(input.lastReviewedAt),
      shortDescription: input.shortDescription,
      description: input.description,
      recommendationReason: input.recommendationReason,
      features: input.features,
      pros: input.pros,
      cons: input.cons,
      useCases: input.useCases,
      targetAudience: input.targetAudience,
      considerations: input.considerations,
    });
  }

  const prevSlug = existing.slug;
  const affiliateUrl = input.affiliate?.url?.trim() ?? "";
  await assertAffiliateActivationAllowed(
    Boolean(affiliateUrl && input.affiliate?.isActive)
  );
  const affiliateChanged =
    affiliateUrl !== existing.affiliate.url ||
    Boolean(input.affiliate?.isActive) !== existing.affiliate.isActive;

  existing.name = input.name;
  existing.slug = nextSlug;
  existing.brand = input.brand;
  existing.productType = input.productType;
  existing.bookDetails = input.bookDetails;
  existing.sourceInformation = input.sourceInformation;
  existing.lastReviewedAt = parseOptionalDate(input.lastReviewedAt);
  existing.shortDescription = input.shortDescription;
  existing.description = input.description;
  existing.categoryId = new mongoose.Types.ObjectId(input.categoryId);
  existing.subcategoryId = input.subcategoryId
    ? new mongoose.Types.ObjectId(input.subcategoryId)
    : null;
  existing.tags = input.tags;
  existing.mainImageId = input.mainImageId
    ? new mongoose.Types.ObjectId(input.mainImageId)
    : null;
  existing.imageIds = input.imageIds.map((m) => new mongoose.Types.ObjectId(m));
  existing.recommendationReason = input.recommendationReason;
  existing.features = input.features;
  existing.benefits = input.benefits;
  existing.pros = input.pros;
  existing.cons = input.cons;
  existing.useCases = input.useCases;
  existing.targetAudience = input.targetAudience;
  existing.considerations = input.considerations;
  existing.affiliate = {
    url: affiliateUrl,
    isActive: Boolean(affiliateUrl && input.affiliate?.isActive),
    updatedAt: affiliateChanged ? new Date() : existing.affiliate.updatedAt,
  };
  existing.featured = input.featured;
  existing.trending = input.trending;
  existing.showOnHomepage = input.showOnHomepage;
  existing.displayOrder = input.displayOrder;
  existing.status = nextStatus;
  if (nextStatus === "PUBLISHED" && !existing.publishedAt) {
    existing.publishedAt = new Date();
  }
  existing.seo = {
    title: input.seo.title,
    description: input.seo.description,
    socialImageId: input.seo.socialImageId
      ? new mongoose.Types.ObjectId(input.seo.socialImageId)
      : null,
  };
  existing.updatedBy = new mongoose.Types.ObjectId(actor.id);
  existing.version += 1;

  await existing.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_PRODUCT",
    resourceType: "PRODUCT",
    resourceId: id,
    description: `${actor.name} updated product "${existing.name}".`,
  });

  if (affiliateChanged) {
    await logActivity({
      userId: actor.id,
      actorName: actor.name,
      action: "UPDATE_PRODUCT_AFFILIATE",
      resourceType: "AFFILIATE",
      resourceId: id,
      description: `${actor.name} updated affiliate settings for "${existing.name}".`,
    });
  }

  revalidatePublicProducts(prevSlug);
  revalidatePublicProducts(existing.slug);
  return getProductById(id);
}

export async function transitionProductStatus(
  id: string,
  targetStatus: ContentStatus,
  actor: AuthenticatedAdmin,
  expectedVersion?: number
): Promise<SerializedProduct> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Product not found.");
  }
  await connectDB();
  const doc = await ProductModel.findById(id);
  if (!doc) {
    throw new NotFoundError("Product not found.");
  }

  if (expectedVersion !== undefined && doc.version !== expectedVersion) {
    throw new ConflictError(
      "Product version conflict. Please reload before changing status."
    );
  }

  if (targetStatus === "PUBLISHED") {
    await assertProductPublishRequirements({
      name: doc.name,
      slug: doc.slug,
      categoryId: doc.categoryId,
      mainImageId: doc.mainImageId,
      imageIds: doc.imageIds,
      seo: { socialImageId: doc.seo?.socialImageId ?? null },
      productType: doc.productType,
      bookDetails: doc.bookDetails,
      sourceInformation: doc.sourceInformation,
      lastReviewedAt: doc.lastReviewedAt,
      shortDescription: doc.shortDescription,
      description: doc.description,
      recommendationReason: doc.recommendationReason,
      features: doc.features,
      pros: doc.pros,
      cons: doc.cons,
      useCases: doc.useCases,
      targetAudience: doc.targetAudience,
      considerations: doc.considerations,
    });
    if (!doc.publishedAt) {
      doc.publishedAt = new Date();
    }
  }

  doc.status = targetStatus;
  doc.updatedBy = new mongoose.Types.ObjectId(actor.id);
  doc.version += 1;
  await doc.save();

  const actionLabel =
    targetStatus === "PUBLISHED"
      ? "PUBLISH_PRODUCT"
      : targetStatus === "ARCHIVED"
        ? "ARCHIVE_PRODUCT"
        : "UNPUBLISH_PRODUCT";

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: actionLabel,
    resourceType: "PRODUCT",
    resourceId: id,
    description: `${actor.name} set product "${doc.name}" to ${targetStatus}.`,
  });

  revalidatePublicProducts(doc.slug);
  return getProductById(id);
}

export async function duplicateProductAsDraft(
  id: string,
  actor: AuthenticatedAdmin
): Promise<SerializedProduct> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Product not found.");
  }
  await connectDB();
  const source = await ProductModel.findById(id).lean();
  if (!source) {
    throw new NotFoundError("Product not found.");
  }

  const copySlug = `${source.slug}-copy-${Date.now().toString(36)}`;
  const copy = await ProductModel.create({
    name: `${source.name} (Copy)`,
    slug: copySlug.slice(0, 140),
    brand: source.brand,
    productType: source.productType,
    bookDetails: source.bookDetails,
    sourceInformation: source.sourceInformation,
    lastReviewedAt: source.lastReviewedAt,
    shortDescription: source.shortDescription,
    description: source.description,
    categoryId: source.categoryId,
    subcategoryId: source.subcategoryId,
    tags: source.tags,
    mainImageId: source.mainImageId,
    imageIds: source.imageIds,
    recommendationReason: source.recommendationReason,
    features: source.features,
    benefits: source.benefits,
    pros: source.pros,
    cons: source.cons,
    useCases: source.useCases,
    targetAudience: source.targetAudience,
    considerations: source.considerations,
    affiliate: {
      url: source.affiliate?.url ?? "",
      isActive: false,
      updatedAt: null,
    },
    featured: false,
    trending: false,
    showOnHomepage: false,
    displayOrder: source.displayOrder,
    status: "DRAFT",
    seo: source.seo,
    createdBy: new mongoose.Types.ObjectId(actor.id),
    updatedBy: new mongoose.Types.ObjectId(actor.id),
    publishedAt: null,
    version: 1,
  });

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "DUPLICATE_PRODUCT",
    resourceType: "PRODUCT",
    resourceId: copy._id.toString(),
    description: `${actor.name} duplicated product "${source.name}" as draft.`,
  });

  return getProductById(copy._id.toString());
}

export async function deleteProductSafely(
  id: string,
  actor: AuthenticatedAdmin
): Promise<void> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Product not found.");
  }
  await connectDB();
  const doc = await ProductModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Product not found.");
  }

  const oid = new mongoose.Types.ObjectId(id);

  // Clean up references in collections, articles, and homepage sections without touching shared Media
  await Promise.all([
    CollectionModel.updateMany(
      { productIds: oid },
      { $pull: { productIds: oid } }
    ),
    ArticleModel.updateMany(
      { relatedProductIds: oid },
      { $pull: { relatedProductIds: oid } }
    ),
    SiteSettingsModel.updateMany(
      { "homepageSections.selectedProductIds": oid },
      { $pull: { "homepageSections.$[].selectedProductIds": oid } }
    ),
    ProductModel.deleteOne({ _id: oid }),
  ]);

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "DELETE_PRODUCT",
    resourceType: "PRODUCT",
    resourceId: id,
    description: `${actor.name} permanently deleted product "${doc.name}".`,
  });

  revalidatePublicProducts(doc.slug);
}
