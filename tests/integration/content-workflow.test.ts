import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import sharp from "sharp";
import mongoose from "mongoose";
import {
  clearTestDatabase,
  closeTestDatabase,
  initTestDatabase,
} from "./helpers";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { ConflictError, NotFoundError } from "@/lib/errors";
import {
  processAndUploadMedia,
  verifyMediaRights,
  deleteMediaSafely,
  getMediaReferences,
} from "@/modules/media/service";
import { createCategory, updateCategory, deleteCategorySafely, listActiveCategories } from "@/modules/categories/service";
import {
  createProduct,
  getPublicProductBySlug,
  listPublicProducts,
  transitionProductStatus,
  updateProduct,
  deleteProductSafely,
} from "@/modules/products/service";
import {
  createCollection,
  getPublicCollectionBySlug,
} from "@/modules/collections/service";
import {
  createArticle,
  getPublicArticleBySlug,
  transitionArticleStatus,
} from "@/modules/articles/service";
import { performGlobalSearch } from "@/modules/search/service";
import { ProductModel } from "@/modules/products/model";
import { MediaModel } from "@/modules/media/model";
import type { ProductPayloadInput } from "@/modules/products/validation";

const actor: AuthenticatedAdmin = {
  id: new mongoose.Types.ObjectId().toString(),
  name: "Admin One",
  email: "admin1@test.local",
  role: "SUPER_ADMIN",
  sessionVersion: 1,
  lastLoginAt: null,
};

async function makePng(width = 800, height = 600): Promise<Buffer> {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 45, g: 90, b: 67 },
    },
  })
    .png()
    .toBuffer();
}

async function uploadTestImage(name = "test-image.png", verified = true) {
  const media = await processAndUploadMedia({
    buffer: await makePng(),
    originalFileName: name,
    mimeType: "image/png",
    title: `Test fixture image ${name}`,
    altText: "Test image alt text",
    source: "Test fixture original artwork",
    creator: "Test fixture creator",
    licenseType: "ORIGINAL_WORK",
    licenseInformation: "Test fixture created for automated tests.",
    commercialUse: "ALLOWED",
    assetType: "ORIGINAL_GRAPHIC",
    actor,
  });
  if (!verified) return media;
  return verifyMediaRights(
    media._id,
    { status: "VERIFIED", verificationNotes: "Test fixture rights verified." },
    actor
  );
}

function productInput(overrides: Partial<ProductPayloadInput> = {}): ProductPayloadInput {
  const base: ProductPayloadInput = {
    name: "Test Desk Organizer",
    brand: "",
    productType: "GENERAL",
    bookDetails: {
      author: "",
      genre: "",
      edition: "",
      isbn: "",
      readingPreferences: "",
    },
    sourceInformation:
      "Test fixture based on the creator's original desk setup notes and stated specifications.",
    lastReviewedAt: "2026-01-15T00:00:00.000Z",
    shortDescription: "Keeps stationery and cables tidy on a small desk.",
    description:
      "A compact organizer that keeps stationery, charging cables, and notes together on a compact desk.",
    categoryId: "",
    subcategoryId: null,
    tags: ["desk"],
    mainImageId: null,
    imageIds: [],
    recommendationReason:
      "Simple everyday utility for keeping a compact desk tidy without extra storage furniture.",
    features: ["Feature one"],
    benefits: ["Benefit one"],
    pros: ["Easy to place"],
    cons: ["Measure your desk first"],
    useCases: ["Small desks"],
    targetAudience: ["Students"],
    considerations: ["Check dimensions"],
    affiliate: { url: "", isActive: false },
    featured: false,
    trending: false,
    showOnHomepage: false,
    displayOrder: 0,
    seo: { title: "", description: "", socialImageId: null },
  };
  return { ...base, ...overrides };
}

beforeAll(async () => {
  await initTestDatabase();
});

beforeEach(async () => {
  await clearTestDatabase();
});

afterAll(async () => {
  await closeTestDatabase();
});

describe("publishing workflow", () => {
  it("publishes a product without an affiliate URL and hides drafts/archived content", async () => {
    const cat = await createCategory(
      {
        name: "Desk Essentials",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: true,
        showInNavigation: true,
        featured: false,
        seo: { title: "", description: "" },
      },
      actor
    );
    const media = await uploadTestImage();

    const draft = await createProduct(
      productInput({ categoryId: cat._id, mainImageId: media._id }),
      actor
    );
    expect(draft.status).toBe("DRAFT");
    expect(await getPublicProductBySlug(draft.slug)).toBeNull();
    expect((await listPublicProducts({})).items).toHaveLength(0);

    const published = await transitionProductStatus(draft._id, "PUBLISHED", actor);
    expect(published.status).toBe("PUBLISHED");
    expect(published.affiliate.url).toBe("");
    // Affiliate URL is not required for publishing
    expect(published.publishedAt).not.toBeNull();

    const publicProduct = await getPublicProductBySlug(draft.slug);
    expect(publicProduct).not.toBeNull();
    expect(publicProduct?.name).toBe("Test Desk Organizer");
    expect(publicProduct?.mainImageUrl).toBe(`/api/media/${media._id}`);

    // Stale version update should be rejected (optimistic concurrency)
    await expect(
      updateProduct(
        draft._id,
        productInput({ categoryId: cat._id, mainImageId: media._id, name: "Stale Edit", version: 1 }),
        actor
      )
    ).rejects.toBeInstanceOf(ConflictError);

    const updated = await updateProduct(
      draft._id,
      productInput({
        categoryId: cat._id,
        mainImageId: media._id,
        name: "Updated Desk Organizer",
        version: published.version,
      }),
      actor
    );
    expect(updated.name).toBe("Updated Desk Organizer");
    expect(updated.slug).toBe("updated-desk-organizer");
    expect((await getPublicProductBySlug(updated.slug))?.name).toBe("Updated Desk Organizer");

    // Archiving removes it from public view
    await transitionProductStatus(draft._id, "ARCHIVED", actor);
    expect(await getPublicProductBySlug(updated.slug)).toBeNull();
    expect((await listPublicProducts({})).items).toHaveLength(0);
  });

  it("blocks deleting a category referenced by products and hides products when category is inactive", async () => {
    const cat = await createCategory(
      {
        name: "Study Essentials",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: true,
        showInNavigation: true,
        featured: true,
        seo: { title: "", description: "" },
      },
      actor
    );
    const media = await uploadTestImage();
    const product = await createProduct(
      productInput({ name: "Study Lamp", categoryId: cat._id, mainImageId: media._id, status: "PUBLISHED" }),
      actor
    );

    await expect(deleteCategorySafely(cat._id, actor)).rejects.toBeInstanceOf(ConflictError);

    await updateCategory(
      cat._id,
      {
        name: "Study Essentials",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: false,
        showInNavigation: true,
        featured: true,
        seo: { title: "", description: "" },
      },
      actor
    );

    // Documented visibility rule: products in inactive categories are hidden from public
    expect(await getPublicProductBySlug(product.slug)).toBeNull();
    expect((await listActiveCategories()).find((c) => c._id === cat._id)).toBeUndefined();
    expect((await listPublicProducts({})).items).toHaveLength(0);
  });

  it("shows only published active products in collections, preserving order", async () => {
    const cat = await createCategory(
      {
        name: "Home Organization",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: true,
        showInNavigation: true,
        featured: false,
        seo: { title: "", description: "" },
      },
      actor
    );
    const media = await uploadTestImage();
    const p1 = await createProduct(
      productInput({ name: "Basket One", categoryId: cat._id, mainImageId: media._id, status: "PUBLISHED" }),
      actor
    );
    const p2 = await createProduct(
      productInput({ name: "Basket Two", categoryId: cat._id, mainImageId: media._id, status: "PUBLISHED" }),
      actor
    );

    await createCollection(
      {
        title: "Small Space Set",
        description: "Storage helpers.",
        coverImageId: null,
        productIds: [p2._id, p1._id],
        featured: true,
        displayOrder: 0,
        status: "PUBLISHED",
        seo: { title: "", description: "" },
      },
      actor
    );

    const result = await getPublicCollectionBySlug("small-space-set");
    expect(result?.products.map((p) => p._id)).toEqual([p2._id, p1._id]);

    await transitionProductStatus(p1._id, "ARCHIVED", actor);
    const afterArchive = await getPublicCollectionBySlug("small-space-set");
    expect(afterArchive?.products.map((p) => p._id)).toEqual([p2._id]);
  });

  it("sanitizes article HTML and respects draft/published visibility", async () => {
    const article = await createArticle(
      {
        title: "Desk Setup Buying Guide",
        excerpt: "A practical guide to choosing desk essentials for small rooms.",
        content:
          '<p>Helpful content for choosing desk items.</p><script>alert("xss")</script><a href="javascript:alert(1)">bad</a>',
        featuredImageId: null,
        categoryId: null,
        tags: ["desk"],
        relatedProductIds: [],
        relatedCollectionIds: [],
        featured: false,
        status: "DRAFT",
        seo: { title: "", description: "" },
      },
      actor
    );

    expect(await getPublicArticleBySlug(article.slug)).toBeNull();
    const stored = await mongoose.connection
      .collection("articles")
      .findOne({ slug: article.slug });
    expect(String(stored?.content)).not.toContain("<script");
    expect(String(stored?.content)).not.toContain("javascript:");

    await transitionArticleStatus(article._id, "PUBLISHED", actor);
    const published = await getPublicArticleBySlug(article.slug);
    expect(published).not.toBeNull();
    expect(published?.content).not.toContain("<script");

    await transitionArticleStatus(article._id, "DRAFT", actor);
    expect(await getPublicArticleBySlug(article.slug)).toBeNull();
  });

  it("returns published products in search and safely escapes special query characters", async () => {
    const cat = await createCategory(
      {
        name: "Bamboo Things",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: true,
        showInNavigation: true,
        featured: false,
        seo: { title: "", description: "" },
      },
      actor
    );
    const media = await uploadTestImage();
    const pub = await createProduct(
      productInput({
        name: "Bamboo Desk Tray",
        categoryId: cat._id,
        mainImageId: media._id,
        status: "PUBLISHED",
        tags: ["bamboo", "desk"],
      }),
      actor
    );
    await createProduct(
      productInput({
        name: "Bamboo Draft Tray",
        categoryId: cat._id,
        mainImageId: media._id,
        status: "DRAFT",
        tags: ["bamboo"],
      }),
      actor
    );

    const results = await performGlobalSearch({ q: "bamboo" });
    expect(results.products.map((p) => p._id)).toContain(pub._id);
    expect(results.products.every((p) => p.status === "PUBLISHED")).toBe(true);
    expect(results.totalProducts).toBe(1);

    const special = await performGlobalSearch({ q: "((((" });
    expect(special.totalResults).toBe(0);
  });
});

describe("media pipeline and safety", () => {
  it("processes uploads to WebP, reports metadata, and enforces reference protection", async () => {
    const media = await uploadTestImage("photo.png");
    expect(media.mimeType).toBe("image/webp");
    expect(media.width).toBe(800);
    expect(media.height).toBe(600);
    expect(media.url).toBe(`/api/media/${media._id}`);

    const rawDoc = await MediaModel.findById(media._id).select("+data").lean();
    expect(rawDoc?.data).toBeTruthy();
    const binaryBuffer = (rawDoc?.data as unknown as { buffer?: Buffer }).buffer;
    expect(binaryBuffer).toBeInstanceOf(Buffer);
    expect(binaryBuffer!.length).toBeGreaterThan(0);
    expect(rawDoc?.mimeType).toBe("image/webp");

    const unused = await uploadTestImage("unused.png");
    expect(await getMediaReferences(unused._id)).toHaveLength(0);
    await deleteMediaSafely(unused._id, actor);
    expect(await MediaModel.findById(unused._id)).toBeNull();

    const cat = await createCategory(
      {
        name: "Kitchen",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: true,
        showInNavigation: true,
        featured: false,
        seo: { title: "", description: "" },
      },
      actor
    );
    await createProduct(
      productInput({ name: "Spice Jars", categoryId: cat._id, mainImageId: media._id, status: "DRAFT" }),
      actor
    );
    expect((await getMediaReferences(media._id)).length).toBeGreaterThan(0);
    await expect(deleteMediaSafely(media._id, actor)).rejects.toBeInstanceOf(ConflictError);
  });

  it("rejects unsupported files, disguised files, and oversized payloads", async () => {
    await expect(
      processAndUploadMedia({
        buffer: Buffer.from("not an image"),
        originalFileName: "notes.txt",
        mimeType: "text/plain",
        actor,
      })
    ).rejects.toThrow();

    await expect(
      processAndUploadMedia({
        buffer: Buffer.from("not really a png"),
        originalFileName: "fake.png",
        mimeType: "image/png",
        actor,
      })
    ).rejects.toThrow(/valid JPEG, PNG, or WebP|signature/i);

    const oversized = Buffer.alloc(6 * 1024 * 1024, 1);
    await expect(
      processAndUploadMedia({
        buffer: oversized,
        originalFileName: "huge.png",
        mimeType: "image/png",
        actor,
      })
    ).rejects.toThrow(/5 MB|exceeds/i);
  });

  it("deletes unused media and preserves activity records and unrelated data", async () => {
    const media = await uploadTestImage("temp.png");
    await deleteMediaSafely(media._id, actor);
    expect(await MediaModel.findById(media._id)).toBeNull();
    const activityCount = await mongoose.connection
      .collection("activitylogs")
      .countDocuments({ action: "DELETE_MEDIA" });
    expect(activityCount).toBe(1);
  });
});

describe("safe product deletion", () => {
  it("handles collection references when deleting a product permanently", async () => {
    const cat = await createCategory(
      {
        name: "Travel",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: true,
        showInNavigation: true,
        featured: false,
        seo: { title: "", description: "" },
      },
      actor
    );
    const media = await uploadTestImage();
    const product = await createProduct(
      productInput({ name: "Travel Organizer", categoryId: cat._id, mainImageId: media._id, status: "PUBLISHED" }),
      actor
    );
    await createCollection(
      {
        title: "Travel Set",
        description: "Travel helpers.",
        coverImageId: null,
        productIds: [product._id],
        featured: false,
        displayOrder: 0,
        status: "PUBLISHED",
        seo: { title: "", description: "" },
      },
      actor
    );

    await deleteProductSafely(product._id, actor);
    expect(await ProductModel.findById(product._id)).toBeNull();
    const collection = await mongoose.connection
      .collection("collections")
      .findOne({ slug: "travel-set" });
    expect(collection?.productIds).toHaveLength(0);
    // Shared media is not automatically deleted
    expect(await MediaModel.findById(media._id)).not.toBeNull();

    await expect(deleteProductSafely(product._id, actor)).rejects.toBeInstanceOf(NotFoundError);
  });
});
