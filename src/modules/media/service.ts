import path from "node:path";
import mongoose from "mongoose";
import sharp from "sharp";
import {
  ASSET_TYPES,
  MEDIA_CONSTRAINTS,
  type AssetType,
  type CommercialUseStatus,
  type MediaLicenseType,
  type MediaVerificationStatus,
} from "@/config/constants";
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
import type { UpdateMediaInput, VerifyMediaInput } from "./validation";

export interface SerializedMedia {
  _id: string;
  title: string;
  originalFileName: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  sourceUrl: string;
  creator: string;
  licenseType: MediaLicenseType;
  licenseUrl: string;
  licenseInformation: string;
  attributionRequirements: string;
  commercialUse: CommercialUseStatus;
  assetType: AssetType;
  verificationStatus: MediaVerificationStatus;
  verificationNotes: string;
  verifiedBy: string | null;
  verifiedAt: string | null;
  uploadedBy: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  references?: MediaUsageReference[];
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
  title?: string;
  originalFileName: string;
  fileName: string;
  mimeType: string;
  originalSize: number;
  size: number;
  width: number;
  height: number;
  altText: string;
  source: string;
  sourceUrl?: string;
  creator?: string;
  licenseType?: MediaLicenseType;
  licenseUrl?: string;
  licenseInformation: string;
  attributionRequirements?: string;
  commercialUse?: CommercialUseStatus;
  assetType?: AssetType;
  verificationStatus?: MediaVerificationStatus;
  verificationNotes?: string;
  verifiedBy?: mongoose.Types.ObjectId | null;
  verifiedAt?: Date | null;
  uploadedBy: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}): SerializedMedia {
  const id = doc._id.toString();
  return {
    _id: id,
    title: doc.title ?? "",
    originalFileName: doc.originalFileName,
    fileName: doc.fileName,
    mimeType: doc.mimeType,
    originalSize: doc.originalSize,
    size: doc.size,
    width: doc.width,
    height: doc.height,
    altText: doc.altText,
    source: doc.source,
    sourceUrl: doc.sourceUrl ?? "",
    creator: doc.creator ?? "",
    licenseType: doc.licenseType ?? "UNKNOWN",
    licenseUrl: doc.licenseUrl ?? "",
    licenseInformation: doc.licenseInformation,
    attributionRequirements: doc.attributionRequirements ?? "",
    commercialUse: doc.commercialUse ?? "UNKNOWN",
    assetType: doc.assetType ?? "ORIGINAL_PHOTOGRAPHY",
    verificationStatus: doc.verificationStatus ?? "PENDING",
    verificationNotes: doc.verificationNotes ?? "",
    verifiedBy: doc.verifiedBy ? doc.verifiedBy.toString() : null,
    verifiedAt: doc.verifiedAt ? new Date(doc.verifiedAt).toISOString() : null,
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
  title?: string;
  altText?: string;
  source?: string;
  sourceUrl?: string;
  creator?: string;
  licenseType?: MediaLicenseType;
  licenseUrl?: string;
  licenseInformation?: string;
  attributionRequirements?: string;
  commercialUse?: CommercialUseStatus;
  assetType?: AssetType;
  variant?: "product" | "editorial";
  actor: AuthenticatedAdmin;
}): Promise<SerializedMedia> {
  const { buffer, originalFileName, mimeType } = params;

  if (params.assetType === "AMAZON_PROVIDED_CONTENT") {
    throw new ValidationError(
      "Amazon-provided content cannot be cached in MongoDB binary storage. Future Amazon integrations must reference authorized images under Amazon's licensing and refresh rules instead of uploading them here."
    );
  }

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
    title: (params.title ?? "").trim().slice(0, 200),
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
    sourceUrl: (params.sourceUrl ?? "").trim().slice(0, 1000),
    creator: (params.creator ?? "").trim().slice(0, 200),
    licenseType: params.licenseType ?? "UNKNOWN",
    licenseUrl: (params.licenseUrl ?? "").trim().slice(0, 1000),
    licenseInformation: (params.licenseInformation ?? "").trim().slice(0, 500),
    attributionRequirements: (params.attributionRequirements ?? "")
      .trim()
      .slice(0, 1000),
    commercialUse: params.commercialUse ?? "UNKNOWN",
    assetType: params.assetType ?? "ORIGINAL_PHOTOGRAPHY",
    verificationStatus: "PENDING",
    verificationNotes: "",
    verifiedBy: null,
    verifiedAt: null,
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
    )} KB). Pending rights verification.`,
  });

  return serializeMediaDoc(created);
}

export async function listMedia(params: {
  search?: string;
  page?: string | number;
  pageSize?: string | number;
  verificationStatus?: string;
  assetType?: string;
  includeReferences?: boolean;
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
      { title: { $regex: safe, $options: "i" } },
      { fileName: { $regex: safe, $options: "i" } },
      { originalFileName: { $regex: safe, $options: "i" } },
      { altText: { $regex: safe, $options: "i" } },
      { creator: { $regex: safe, $options: "i" } },
      { source: { $regex: safe, $options: "i" } },
    ];
  }
  if (
    params.verificationStatus &&
    ["PENDING", "VERIFIED", "REJECTED"].includes(params.verificationStatus)
  ) {
    query.verificationStatus = params.verificationStatus;
  }
  if (
    params.assetType &&
    (ASSET_TYPES as readonly string[]).includes(params.assetType)
  ) {
    query.assetType = params.assetType;
  }

  const [docs, total] = await Promise.all([
    MediaModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    MediaModel.countDocuments(query),
  ]);

  const items = docs.map(serializeMediaDoc);
  if (params.includeReferences && items.length > 0) {
    const references = await getMediaReferencesForIds(
      items.map((item) => item._id)
    );
    for (const item of items) {
      item.references = references.get(item._id) ?? [];
    }
  }

  return {
    items,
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
    await connectDB();
    const rights = await MediaModel.findById(id)
      .select("verificationStatus commercialUse assetType")
      .lean();
    if (
      !rights ||
      rights.verificationStatus !== "VERIFIED" ||
      rights.commercialUse !== "ALLOWED" ||
      rights.assetType === "AMAZON_PROVIDED_CONTENT"
    ) {
      throw new NotFoundError("Image not found.");
    }
  }

  const binary = await mediaStorage.getBinaryById(id);
  if (!binary) {
    throw new NotFoundError("Image not found.");
  }
  return binary;
}

function getRightsVerificationIssues(doc: {
  title?: string;
  altText: string;
  source: string;
  creator?: string;
  licenseType?: string;
  licenseUrl?: string;
  licenseInformation?: string;
  commercialUse?: string;
  assetType?: string;
}): string[] {
  const issues: string[] = [];
  if (!doc.title || doc.title.trim().length < 2) {
    issues.push("a descriptive image title");
  }
  if (!doc.altText || doc.altText.trim().length < 3) {
    issues.push("alt text");
  }
  if (!doc.source || doc.source.trim().length < 2) {
    issues.push("source name");
  }
  if (!doc.creator || doc.creator.trim().length < 2) {
    issues.push("creator or copyright owner");
  }
  if (!doc.licenseType || doc.licenseType === "UNKNOWN") {
    issues.push("a known licence type");
  }
  if (
    ["LICENSED_STOCK", "AUTHORIZED_PRODUCT_IMAGE"].includes(
      doc.assetType ?? ""
    ) &&
    !doc.licenseUrl?.trim() &&
    !doc.licenseInformation?.trim()
  ) {
    issues.push("licence URL or permission notes");
  }
  if (doc.commercialUse !== "ALLOWED") {
    issues.push("commercial-use permission confirmed as allowed");
  }
  if (doc.assetType === "AMAZON_PROVIDED_CONTENT") {
    issues.push("non-Amazon-cached asset type");
  }
  return issues;
}

export function isMediaRightsVerified(doc: {
  verificationStatus?: string;
  commercialUse?: string;
  assetType?: string;
}): boolean {
  return (
    doc.verificationStatus === "VERIFIED" &&
    doc.commercialUse === "ALLOWED" &&
    doc.assetType !== "AMAZON_PROVIDED_CONTENT"
  );
}

export async function assertMediaPublishable(
  mediaIds: Array<string | mongoose.Types.ObjectId | null | undefined>,
  contextLabel: string
): Promise<void> {
  const ids = Array.from(
    new Set(
      mediaIds
        .filter((value): value is string | mongoose.Types.ObjectId => Boolean(value))
        .map((value) => value.toString())
    )
  );
  if (ids.length === 0) return;
  if (ids.some((id) => !isValidObjectId(id))) {
    throw new ValidationError(`${contextLabel} references an invalid media asset.`);
  }
  await connectDB();
  const docs = await MediaModel.find({
    _id: { $in: ids.map((id) => new mongoose.Types.ObjectId(id)) },
  })
    .select("title originalFileName fileName altText verificationStatus commercialUse assetType")
    .lean();
  const byId = new Map(docs.map((doc) => [doc._id.toString(), doc]));

  for (const id of ids) {
    const doc = byId.get(id);
    if (!doc) {
      throw new ValidationError(
        `${contextLabel} references a media asset that no longer exists.`
      );
    }
    if (!isMediaRightsVerified(doc)) {
      const label = doc.title || doc.fileName || doc.originalFileName || id;
      const status = doc.verificationStatus ?? "PENDING";
      throw new ValidationError(
        `${contextLabel} cannot be published because image "${label}" is not verified for public commercial use (status: ${status}). Verify its source, licence, and commercial-use permission in the Media Library.`
      );
    }
  }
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

  const rightsFields: Array<keyof UpdateMediaInput> = [
    "title",
    "source",
    "sourceUrl",
    "creator",
    "licenseType",
    "licenseUrl",
    "licenseInformation",
    "attributionRequirements",
    "commercialUse",
    "assetType",
  ];
  const previousRightsSnapshot = JSON.stringify({
    title: doc.title ?? "",
    source: doc.source ?? "",
    sourceUrl: doc.sourceUrl ?? "",
    creator: doc.creator ?? "",
    licenseType: doc.licenseType ?? "UNKNOWN",
    licenseUrl: doc.licenseUrl ?? "",
    licenseInformation: doc.licenseInformation ?? "",
    attributionRequirements: doc.attributionRequirements ?? "",
    commercialUse: doc.commercialUse ?? "UNKNOWN",
    assetType: doc.assetType ?? "ORIGINAL_PHOTOGRAPHY",
  });

  if (input.altText !== undefined) doc.altText = input.altText;
  if (input.title !== undefined) doc.title = input.title;
  if (input.source !== undefined) doc.source = input.source;
  if (input.sourceUrl !== undefined) doc.sourceUrl = input.sourceUrl;
  if (input.creator !== undefined) doc.creator = input.creator;
  if (input.licenseType !== undefined) doc.licenseType = input.licenseType;
  if (input.licenseUrl !== undefined) doc.licenseUrl = input.licenseUrl;
  if (input.licenseInformation !== undefined) {
    doc.licenseInformation = input.licenseInformation;
  }
  if (input.attributionRequirements !== undefined) {
    doc.attributionRequirements = input.attributionRequirements;
  }
  if (input.commercialUse !== undefined) doc.commercialUse = input.commercialUse;
  if (input.assetType !== undefined) doc.assetType = input.assetType;

  const nextRightsSnapshot = JSON.stringify({
    title: doc.title ?? "",
    source: doc.source ?? "",
    sourceUrl: doc.sourceUrl ?? "",
    creator: doc.creator ?? "",
    licenseType: doc.licenseType ?? "UNKNOWN",
    licenseUrl: doc.licenseUrl ?? "",
    licenseInformation: doc.licenseInformation ?? "",
    attributionRequirements: doc.attributionRequirements ?? "",
    commercialUse: doc.commercialUse ?? "UNKNOWN",
    assetType: doc.assetType ?? "ORIGINAL_PHOTOGRAPHY",
  });
  const rightsChanged =
    rightsFields.some((field) => input[field] !== undefined) &&
    previousRightsSnapshot !== nextRightsSnapshot;
  if (rightsChanged && doc.verificationStatus !== "PENDING") {
    doc.verificationStatus = "PENDING";
    doc.verifiedBy = null;
    doc.verifiedAt = null;
  }
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action: "UPDATE_MEDIA",
    resourceType: "MEDIA",
    resourceId: id,
    description: `${actor.name} updated metadata for image "${doc.fileName}".${
      rightsChanged
        ? " Rights changed; verification reset to PENDING."
        : ""
    }`,
  });

  return serializeMediaDoc(doc);
}

export async function verifyMediaRights(
  id: string,
  input: VerifyMediaInput,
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

  if (input.status === "VERIFIED") {
    const issues = getRightsVerificationIssues(doc);
    if (issues.length > 0) {
      throw new ValidationError(
        `Complete the rights record before verifying: ${issues.join(", ")}.`
      );
    }
  }

  doc.verificationStatus = input.status;
  if (input.verificationNotes !== undefined) {
    doc.verificationNotes = input.verificationNotes;
  }
  if (input.status === "PENDING") {
    doc.verifiedBy = null;
    doc.verifiedAt = null;
  } else {
    doc.verifiedBy = new mongoose.Types.ObjectId(actor.id);
    doc.verifiedAt = new Date();
  }
  await doc.save();

  await logActivity({
    userId: actor.id,
    actorName: actor.name,
    action:
      input.status === "VERIFIED"
        ? "VERIFY_MEDIA_RIGHTS"
        : input.status === "REJECTED"
          ? "REJECT_MEDIA_RIGHTS"
          : "RESET_MEDIA_VERIFICATION",
    resourceType: "MEDIA",
    resourceId: id,
    description: `${actor.name} set image "${doc.fileName}" rights verification to ${input.status}.`,
  });

  return serializeMediaDoc(doc);
}

export async function getMediaReferencesForIds(
  mediaIds: string[]
): Promise<Map<string, MediaUsageReference[]>> {
  const validIds = Array.from(new Set(mediaIds.filter(isValidObjectId)));
  const refsByMedia = new Map<string, MediaUsageReference[]>();
  for (const id of validIds) refsByMedia.set(id, []);
  if (validIds.length === 0) return refsByMedia;

  await connectDB();
  const oids = validIds.map((id) => new mongoose.Types.ObjectId(id));

  const [products, categories, collections, articles, settings] =
    await Promise.all([
      ProductModel.find({
        $or: [
          { mainImageId: { $in: oids } },
          { imageIds: { $in: oids } },
          { "seo.socialImageId": { $in: oids } },
        ],
      })
        .select("name mainImageId imageIds seo.socialImageId")
        .lean(),
      CategoryModel.find({ imageId: { $in: oids } })
        .select("name imageId")
        .lean(),
      CollectionModel.find({ coverImageId: { $in: oids } })
        .select("title coverImageId")
        .lean(),
      ArticleModel.find({})
        .select("title featuredImageId content")
        .lean(),
      SiteSettingsModel.findOne({ key: "default" })
        .select(
          "siteName logoId faviconId seoDefaults.socialImageId homepageSections.imageId"
        )
        .lean(),
    ]);

  const add = (mediaId: string | undefined | null, ref: MediaUsageReference) => {
    if (!mediaId) return;
    const list = refsByMedia.get(mediaId);
    if (list) list.push(ref);
  };

  for (const p of products) {
    const ref: MediaUsageReference = {
      type: "Product",
      id: p._id.toString(),
      label: p.name,
    };
    add(p.mainImageId?.toString(), ref);
    add(p.seo?.socialImageId?.toString(), ref);
    for (const imageId of p.imageIds ?? []) {
      add(imageId.toString(), ref);
    }
  }
  for (const c of categories) {
    add(c.imageId?.toString(), {
      type: "Category",
      id: c._id.toString(),
      label: c.name,
    });
  }
  for (const c of collections) {
    add(c.coverImageId?.toString(), {
      type: "Collection",
      id: c._id.toString(),
      label: c.title,
    });
  }
  for (const a of articles) {
    for (const id of validIds) {
      if (
        a.featuredImageId?.toString() === id ||
        a.content?.includes(id)
      ) {
        add(id, {
          type: "Article",
          id: a._id.toString(),
          label: a.title,
        });
      }
    }
  }
  if (settings) {
    const ref: MediaUsageReference = {
      type: "SiteSettings",
      id: settings._id.toString(),
      label: `${settings.siteName} (Branding / Homepage)`,
    };
    add(settings.logoId?.toString(), ref);
    add(settings.faviconId?.toString(), ref);
    add(settings.seoDefaults?.socialImageId?.toString(), ref);
    for (const section of settings.homepageSections ?? []) {
      add(section.imageId?.toString(), ref);
    }
  }

  for (const [mediaId, refs] of refsByMedia) {
    refsByMedia.set(
      mediaId,
      Array.from(
        new Map(refs.map((ref) => [`${ref.type}:${ref.id}`, ref])).values()
      )
    );
  }

  return refsByMedia;
}

export async function getMediaReferences(
  mediaId: string
): Promise<MediaUsageReference[]> {
  if (!isValidObjectId(mediaId)) return [];
  const map = await getMediaReferencesForIds([mediaId]);
  const refs = map.get(mediaId) ?? [];
  return Array.from(
    new Map(refs.map((ref) => [`${ref.type}:${ref.id}`, ref])).values()
  );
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
