import path from "node:path";
import mongoose from "mongoose";
import sharp from "sharp";
import { MEDIA_CONSTRAINTS } from "@/config/constants";
import { connectDB } from "@/lib/db";
import {
  ConflictError,
  NotFoundError,
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
  ValidationError,
} from "@/lib/errors";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/response";
import { escapeRegex, isValidObjectId, parsePagination, slugify } from "@/lib/utils";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { logActivity } from "@/modules/activity/service";
import { ProductModel } from "@/modules/products/model";
import { CategoryModel } from "@/modules/categories/model";
import { CollectionModel } from "@/modules/collections/model";
import { ArticleModel } from "@/modules/articles/model";
import { SiteSettingsModel } from "@/modules/settings/model";
import { MediaModel } from "./model";
import { mediaStorage } from "./storage";
import type { UpdateMediaInput } from "./validation";

export interface SerializedMedia {
  _id: string;
  originalFileName: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  licenseInformation: string;
  uploadedBy: string;
  url: string;
  createdAt: string;
  updatedAt: string;
}

export interface MediaUsageReference {
  type: "Product" | "Category" | "Collection" | "Article" | "SiteSettings";
  id: string;
  label: string;
}

export interface StorageSummary {
  totalMediaCount: number;
  totalProcessedBytes: number;
  totalOriginalBytes: number;
  averageImageBytes: number;
  unusedMediaCount: number;
  largestImages: Array<{
    _id: string;
    fileName: string;
    size: number;
    width: number;
    height: number;
    url: string;
  }>;
  warningLevel: "normal" | "warning" | "critical";
  warningThresholdBytes: number;
  criticalThresholdBytes: number;
  note: string;
}

function serializeMediaDoc(doc: {
  _id: mongoose.Types.ObjectId;
  originalFileName: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  licenseInformation: string;
  uploadedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}): SerializedMedia {
  const id = doc._id.toString();
  return {
    _id: id,
    originalFileName: doc.originalFileName,
    fileName: doc.fileName,
    mimeType: doc.mimeType,
    originalSize: doc.originalSize,
    size: doc.size,
    width: doc.width,
    height: doc.height,
    altText: doc.altText,
    source: doc.source,
    licenseInformation: doc.licenseInformation,
    uploadedBy: doc.uploadedBy.toString(),
    url: `/api/media/${id}`,
    createdAt: new Date(doc.createdAt).toISOString(),
    updatedAt: new Date(doc.updatedAt).toISOString(),
  };
}

export async function processAndUploadMedia(params: {
  buffer: Buffer;
  originalFileName: string;
  mimeType: string;
  altText?: string;
  source?: string;
  licenseInformation?: string;
  variant?: "product" | "editorial";
  actor: AuthenticatedAdmin;
}): Promise<SerializedMedia> {
  const { buffer, originalFileName, mimeType } = params;

  if (!buffer || buffer.length === 0) {
    throw new ValidationError("Uploaded file is empty.");
  }

  if (buffer.length > MEDIA_CONSTRAINTS.MAX_UPLOAD_BYTES) {
    throw new PayloadTooLargeError(
      "Image exceeds the maximum allowed upload size of 5 MB."
    );
  }

  const ext = path.extname(originalFileName).toLowerCase();
  if (
    !(MEDIA_CONSTRAINTS.ALLOWED_EXTENSIONS as readonly string[]).includes(ext)
  ) {
    throw new UnsupportedMediaTypeError(
      "Only JPEG, PNG, and WebP images are supported."
    );
  }

  if (
    mimeType &&
    !(MEDIA_CONSTRAINTS.ALLOWED_MIME_TYPES as readonly string[]).includes(
      mimeType.toLowerCase()
    )
  ) {
    throw new UnsupportedMediaTypeError(
      "Unsupported file MIME type. Allowed: JPEG, PNG, WebP."
    );
  }

  // Inspect actual binary signature using Sharp
  let metadata: import("sharp").Metadata;
  try {
    metadata = await sharp(buffer).metadata();
  } catch {
    throw new UnsupportedMediaTypeError(
      "File content is not a valid JPEG, PNG, or WebP image."
    );
  }

  if (
    !metadata.format ||
    !["jpeg", "png", "webp"].includes(metadata.format) ||
    !metadata.width ||
    !metadata.height
  ) {
    throw new UnsupportedMediaTypeError(
      "Unsupported or malformed image signature. SVG and non-raster uploads are blocked."
    );
  }

  const quality =
    params.variant === "editorial"
      ? MEDIA_CONSTRAINTS.EDITORIAL_WEBP_QUALITY
      : MEDIA_CONSTRAINTS.PRODUCT_WEBP_QUALITY;

  // Auto-orient via EXIF then strip EXIF metadata & convert to WebP
  const { data: processedBuffer, info } = await sharp(buffer)
    .rotate()
    .resize({
      width: MEDIA_CONSTRAINTS.MAX_PROCESSED_WIDTH,
      withoutEnlargement: true,
    })
    .webp({ quality, effort: 4 })
    .toBuffer({ resolveWithObject: true });

  const baseName =
    slugify(path.basename(originalFileName, ext)) || `image-${Date.now()}`;
  const processedFileName = `${baseName}-${Date.now().toString(36)}.webp`;

  const created = await mediaStorage.save({
    originalFileName: originalFileName.slice(0, 255),
    fileName: processedFileName,
    data: processedBuffer,
    mimeType: "image/webp",
    originalSize: buffer.length,
    size: info.size,
    width: info.width,
    height: info.height,
    altText: (params.altText ?? "").trim().slice(0, 300),
    source: (params.source ?? "").trim().slice(0, 300),
    licenseInformation: (params.licenseInformation ?? "").trim().slice(0, 500),
    uploadedBy: params.actor.id,
  });

  await logActivity({
    userId: params.actor.id,
    actorName: params.actor.name,
    action: "UPLOAD_MEDIA",
    resourceType: "MEDIA",
    resourceId: created._id.toString(),
    description: `${params.actor.name} uploaded image "${processedFileName}" (${Math.round(
      info.size / 1024
    )} KB).`,
  });

  return serializeMediaDoc(created);
}

export async function listMedia(params: {
  search?: string;
  page?: string | number;
  pageSize?: string | number;
}): Promise<{ items: SerializedMedia[]; pagination: PaginationMeta }> {
  await connectDB();
  const { page, pageSize, skip } = parsePagination(
    params.page,
    params.pageSize,
    24
  );

  const query: Record<string, unknown> = {};
  if (params.search && params.search.trim()) {
    const safe = escapeRegex(params.search.trim());
    query.$or = [
      { fileName: { $regex: safe, $options: "i" } },
      { originalFileName: { $regex: safe, $options: "i" } },
      { altText: { $regex: safe, $options: "i" } },
    ];
  }

  const [docs, total] = await Promise.all([
    MediaModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    MediaModel.countDocuments(query),
  ]);

  return {
    items: docs.map(serializeMediaDoc),
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}

export async function getMediaMetadataById(id: string): Promise<SerializedMedia> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Media asset not found.");
  }
  await connectDB();
  const doc = await MediaModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Media asset not found.");
  }
  return serializeMediaDoc(doc);
}

/**
 * Checks whether an image is referenced by any publicly visible entity
 * so unauthenticated requests cannot enumerate or view draft-only media.
 */
export async function isMediaPubliclyAccessible(mediaId: string): Promise<boolean> {
  if (!isValidObjectId(mediaId)) return false;
  await connectDB();
  const oid = new mongoose.Types.ObjectId(mediaId);

  const [pubProduct, activeCategory, pubCollection, pubArticle, siteSettings] =
    await Promise.all([
      ProductModel.exists({
        status: "PUBLISHED",
        $or: [
          { mainImageId: oid },
          { imageIds: oid },
          { "seo.socialImageId": oid },
        ],
      }),
      CategoryModel.exists({ isActive: true, imageId: oid }),
      CollectionModel.exists({ status: "PUBLISHED", coverImageId: oid }),
      ArticleModel.exists({
        status: "PUBLISHED",
        $or: [
          { featuredImageId: oid },
          { content: { $regex: escapeRegex(mediaId), $options: "i" } },
        ],
      }),
      SiteSettingsModel.exists({
        key: "default",
        $or: [
          { logoId: oid },
          { faviconId: oid },
          { "seoDefaults.socialImageId": oid },
          { "homepageSections.imageId": oid },
        ],
      }),
    ]);

  return Boolean(
    pubProduct || activeCategory || pubCollection || pubArticle || siteSettings
  );
}

export async function getMediaBinaryForDelivery(
  id: string,
  options: { isAdmin: boolean }
) {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Image not found.");
  }

  if (!options.isAdmin) {
    const allowed = await isMediaPubliclyAccessible(id);
    if (!allowed) {
      throw new NotFoundError("Image not found.");
    }
  }

  const binary = await mediaStorage.getBinaryById(id);
  if (!binary) {
    throw new NotFoundError("Image not found.");
  }
  return binary;
}

export async function updateMediaMetadata(
  id: string,
  input: UpdateMediaInput,
  actor: AuthenticatedAdmin
): Promise<SerializedMedia> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Media asset not found.");
  }
  await connectDB();
  const doc = await MediaModel.findById(id);
  if (!doc) {
    throw new NotFoundError("Media asset not found.");
  }

  if (input.altText !== undefined) doc.altText = input.altText;
  if (input.source !== undefined) doc.source = input.source;
  if (input.licenseInformation !== undefined) {
    doc.licenseInformation = input.licenseInformation;
  }
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_MEDIA",
    resourceType: "MEDIA",
    resourceId: id,
    description: `${actor.name} updated metadata for image "${doc.fileName}".`,
  });

  return serializeMediaDoc(doc);
}

export async function getMediaReferences(
  mediaId: string
): Promise<MediaUsageReference[]> {
  if (!isValidObjectId(mediaId)) return [];
  await connectDB();
  const oid = new mongoose.Types.ObjectId(mediaId);

  const [products, categories, collections, articles, settings] =
    await Promise.all([
      ProductModel.find({
        $or: [
          { mainImageId: oid },
          { imageIds: oid },
          { "seo.socialImageId": oid },
        ],
      })
        .select("name")
        .lean(),
      CategoryModel.find({ imageId: oid }).select("name").lean(),
      CollectionModel.find({ coverImageId: oid }).select("title").lean(),
      ArticleModel.find({
        $or: [
          { featuredImageId: oid },
          { content: { $regex: escapeRegex(mediaId), $options: "i" } },
        ],
      })
        .select("title")
        .lean(),
      SiteSettingsModel.findOne({
        key: "default",
        $or: [
          { logoId: oid },
          { faviconId: oid },
          { "seoDefaults.socialImageId": oid },
          { "homepageSections.imageId": oid },
        ],
      })
        .select("siteName")
        .lean(),
    ]);

  const refs: MediaUsageReference[] = [];
  products.forEach((p) =>
    refs.push({ type: "Product", id: p._id.toString(), label: p.name })
  );
  categories.forEach((c) =>
    refs.push({ type: "Category", id: c._id.toString(), label: c.name })
  );
  collections.forEach((c) =>
    refs.push({ type: "Collection", id: c._id.toString(), label: c.title })
  );
  articles.forEach((a) =>
    refs.push({ type: "Article", id: a._id.toString(), label: a.title })
  );
  if (settings) {
    refs.push({
      type: "SiteSettings",
      id: settings._id.toString(),
      label: `${settings.siteName} (Branding / Homepage)`,
    });
  }

  return refs;
}

export async function deleteMediaSafely(
  id: string,
  actor: AuthenticatedAdmin
): Promise<void> {
  if (!isValidObjectId(id)) {
    throw new NotFoundError("Media asset not found.");
  }
  await connectDB();
  const doc = await MediaModel.findById(id).lean();
  if (!doc) {
    throw new NotFoundError("Media asset not found.");
  }

  const references = await getMediaReferences(id);
  if (references.length > 0) {
    const summary = references
      .slice(0, 5)
      .map((r) => `${r.type}: ${r.label}`)
      .join(", ");
    throw new ConflictError(
      `Cannot delete image because it is still referenced by ${references.length} item(s): ${summary}.`,
      { references }
    );
  }

  await mediaStorage.deleteById(id);

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "DELETE_MEDIA",
    resourceType: "MEDIA",
    resourceId: id,
    description: `${actor.name} deleted unused image "${doc.fileName}".`,
  });
}

export async function getStorageSummary(): Promise<StorageSummary> {
  await connectDB();

  const [agg, largestDocs, allMediaIds, products, categories, collections, articles, settings] =
    await Promise.all([
      MediaModel.aggregate<{
        count: number;
        totalSize: number;
        totalOriginalSize: number;
      }>([
        {
          $group: {
            _id: null,
            count: { $sum: 1 },
            totalSize: { $sum: "$size" },
            totalOriginalSize: { $sum: "$originalSize" },
          },
        },
      ]),
      MediaModel.find({})
        .sort({ size: -1 })
        .limit(5)
        .select("fileName size width height")
        .lean(),
      MediaModel.find({}).select("_id").lean(),
      ProductModel.find({})
        .select("mainImageId imageIds seo.socialImageId")
        .lean(),
      CategoryModel.find({}).select("imageId").lean(),
      CollectionModel.find({}).select("coverImageId").lean(),
      ArticleModel.find({}).select("featuredImageId content").lean(),
      SiteSettingsModel.findOne({ key: "default" })
        .select("logoId faviconId seoDefaults.socialImageId homepageSections.imageId")
        .lean(),
    ]);

  const usedIds = new Set<string>();
  for (const p of products) {
    if (p.mainImageId) usedIds.add(p.mainImageId.toString());
    if (p.seo?.socialImageId) usedIds.add(p.seo.socialImageId.toString());
    for (const imgId of p.imageIds || []) usedIds.add(imgId.toString());
  }
  for (const c of categories) {
    if (c.imageId) usedIds.add(c.imageId.toString());
  }
  for (const col of collections) {
    if (col.coverImageId) usedIds.add(col.coverImageId.toString());
  }
  for (const a of articles) {
    if (a.featuredImageId) usedIds.add(a.featuredImageId.toString());
  }
  if (settings) {
    if (settings.logoId) usedIds.add(settings.logoId.toString());
    if (settings.faviconId) usedIds.add(settings.faviconId.toString());
    if (settings.seoDefaults?.socialImageId) {
      usedIds.add(settings.seoDefaults.socialImageId.toString());
    }
    for (const sec of settings.homepageSections || []) {
      if (sec.imageId) usedIds.add(sec.imageId.toString());
    }
  }

  // Also check inline /api/media/<id> inside article HTML
  let unusedCount = 0;
  for (const m of allMediaIds) {
    const idStr = m._id.toString();
    if (usedIds.has(idStr)) continue;
    const usedInline = articles.some((a) => a.content?.includes(idStr));
    if (!usedInline) unusedCount += 1;
  }

  const stats = agg[0] ?? { count: 0, totalSize: 0, totalOriginalSize: 0 };
  const averageImageBytes =
    stats.count > 0 ? Math.round(stats.totalSize / stats.count) : 0;

  let warningLevel: StorageSummary["warningLevel"] = "normal";
  if (stats.totalSize >= MEDIA_CONSTRAINTS.STORAGE_CRITICAL_BYTES) {
    warningLevel = "critical";
  } else if (stats.totalSize >= MEDIA_CONSTRAINTS.STORAGE_WARNING_BYTES) {
    warningLevel = "warning";
  }

  return {
    totalMediaCount: stats.count,
    totalProcessedBytes: stats.totalSize,
    totalOriginalBytes: stats.totalOriginalSize,
    averageImageBytes,
    unusedMediaCount: unusedCount,
    largestImages: largestDocs.map((d) => ({
      _id: d._id.toString(),
      fileName: d.fileName,
      size: d.size,
      width: d.width,
      height: d.height,
      url: `/api/media/${d._id.toString()}`,
    })),
    warningLevel,
    warningThresholdBytes: MEDIA_CONSTRAINTS.STORAGE_WARNING_BYTES,
    criticalThresholdBytes: MEDIA_CONSTRAINTS.STORAGE_CRITICAL_BYTES,
    note: "This estimate tracks processed image binaries only. Content documents, activity logs, and MongoDB indexes also consume database storage.",
  };
}
