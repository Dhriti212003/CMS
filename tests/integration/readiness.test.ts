import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import sharp from "sharp";
import mongoose from "mongoose";
import {
  clearTestDatabase,
  closeTestDatabase,
  initTestDatabase,
} from "./helpers";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { ValidationError } from "@/lib/errors";
import {
  processAndUploadMedia,
  updateMediaMetadata,
  verifyMediaRights,
} from "@/modules/media/service";
import {
  createCategory,
  updateCategory,
} from "@/modules/categories/service";
import {
  createProduct,
  getProductPublishReadinessIssues,
  transitionProductStatus,
} from "@/modules/products/service";
import { getOrCreateSiteSettings } from "@/modules/settings/service";
import { getAmazonReadinessSnapshot } from "@/modules/readiness/service";
import type { ProductPayloadInput } from "@/modules/products/validation";

const actor: AuthenticatedAdmin = {
  id: new mongoose.Types.ObjectId().toString(),
  name: "Readiness Admin",
  email: "readiness-admin@test.local",
  role: "SUPER_ADMIN",
  sessionVersion: 1,
  lastLoginAt: null,
};

async function makePng(): Promise<Buffer> {
  return sharp({
    create: {
      width: 640,
      height: 480,
      channels: 3,
      background: { r: 52, g: 88, b: 64 },
    },
  })
    .png()
    .toBuffer();
}

function completeProductInput(
  categoryId: string,
  mainImageId: string | null,
  overrides: Partial<ProductPayloadInput> = {}
): ProductPayloadInput {
  return {
    name: "Original Reading Lamp",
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
      "Original editorial fixture based on the test creator's stated specifications and experience notes.",
    lastReviewedAt: "2026-02-01",
    shortDescription:
      "A compact reading lamp chosen for small bedside tables and focused reading.",
    description:
      "An original editorial fixture describing a compact reading lamp intended for small bedside tables, focused reading, and simple placement without permanent wiring.",
    categoryId,
    subcategoryId: null,
    tags: ["reading"],
    mainImageId,
    imageIds: [],
    recommendationReason:
      "An original test recommendation for readers who need a small, focused bedside light without a large footprint.",
    features: ["Compact shade"],
    benefits: ["Fits small tables"],
    pros: ["Simple placement"],
    cons: ["Check cable length"],
    useCases: ["Bedside reading"],
    targetAudience: ["Small-room readers"],
    considerations: ["Measure the table before buying"],
    affiliate: { url: "", isActive: false },
    featured: false,
    trending: false,
    showOnHomepage: false,
    displayOrder: 0,
    seo: { title: "", description: "", socialImageId: null },
    ...overrides,
  };
}

async function uploadCompleteRightsImage(name: string) {
  return processAndUploadMedia({
    buffer: await makePng(),
    originalFileName: name,
    mimeType: "image/png",
    title: `Original fixture image ${name}`,
    altText: "Original test fixture image for readiness checks",
    source: "Original test fixture artwork",
    creator: "Test fixture creator",
    licenseType: "ORIGINAL_WORK",
    licenseInformation: "Original fixture created for automated tests.",
    commercialUse: "ALLOWED",
    assetType: "ORIGINAL_GRAPHIC",
    actor,
  });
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

describe("product and book editorial readiness", () => {
  it("reports missing original editorial fields and book-specific requirements", () => {
    const generalIssues = getProductPublishReadinessIssues({
      name: "Basic Item",
      slug: "basic-item",
      shortDescription: "Too short",
      description: "Also too short",
      recommendationReason: "",
      features: [],
      pros: [],
      cons: [],
      useCases: [],
      targetAudience: [],
      considerations: [],
    });
    expect(generalIssues).toEqual(
      expect.arrayContaining([
        expect.stringContaining("original overview"),
        expect.stringContaining("recommendation explanation"),
        expect.stringContaining("information source"),
        expect.stringContaining("last reviewed date"),
      ])
    );

    const bookIssues = getProductPublishReadinessIssues({
      name: "A Book",
      slug: "a-book",
      productType: "BOOK",
      bookDetails: {
        author: "",
        genre: "",
        edition: "",
        isbn: "",
        readingPreferences: "",
      },
      sourceInformation: "Publisher notes and editorial research.",
      lastReviewedAt: "2026-02-01",
      shortDescription:
        "A book recommendation for readers who enjoy concise essays.",
      description:
        "An original editorial overview long enough to explain the book's themes, structure, suitability, and reading experience for interested readers.",
      recommendationReason:
        "Chosen for readers who want thoughtful short essays that fit into brief daily reading sessions.",
      features: ["Essay collection"],
      pros: ["Short pieces"],
      cons: ["Not a continuous narrative"],
      useCases: ["Daily reading"],
      targetAudience: ["Busy readers"],
      considerations: ["Check the edition"],
    });
    expect(bookIssues).toEqual(
      expect.arrayContaining([
        "the book author",
        "the book genre",
        "useful reading preferences / suitability notes",
      ])
    );

    const completeBookIssues = getProductPublishReadinessIssues({
      name: "A Book",
      slug: "a-book",
      productType: "BOOK",
      bookDetails: {
        author: "A. Writer",
        genre: "Essays",
        edition: "First",
        isbn: "9780306406157",
        readingPreferences:
          "Suitable for readers who prefer short reflective essays in short sessions.",
      },
      sourceInformation: "Publisher notes and editorial research.",
      lastReviewedAt: "2026-02-01",
      shortDescription:
        "A book recommendation for readers who enjoy concise essays.",
      description:
        "An original editorial overview long enough to explain the book's themes, structure, suitability, and reading experience for interested readers.",
      recommendationReason:
        "Chosen for readers who want thoughtful short essays that fit into brief daily reading sessions.",
      features: ["Essay collection"],
      pros: ["Short pieces"],
      cons: ["Not a continuous narrative"],
      useCases: ["Daily reading"],
      targetAudience: ["Busy readers"],
      considerations: ["Check the edition"],
    });
    expect(completeBookIssues).toEqual([]);
  });
});

describe("media rights verification and publication gating", () => {
  it("requires complete rights metadata, blocks unverified images, and resets verification on rights edits", async () => {
    const cat = await createCategory(
      {
        name: "Readiness Tests",
        description: "",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 0,
        isActive: true,
        showInNavigation: false,
        featured: false,
        seo: { title: "", description: "" },
      },
      actor
    );

    const bareUpload = await processAndUploadMedia({
      buffer: await makePng(),
      originalFileName: "bare-upload.png",
      mimeType: "image/png",
      actor,
    });
    expect(bareUpload.verificationStatus).toBe("PENDING");
    await expect(
      verifyMediaRights(bareUpload._id, { status: "VERIFIED" }, actor)
    ).rejects.toBeInstanceOf(ValidationError);

    const completeUpload = await uploadCompleteRightsImage("gated.png");
    const draft = await createProduct(
      completeProductInput(cat._id, completeUpload._id),
      actor
    );

    await expect(
      transitionProductStatus(draft._id, "PUBLISHED", actor)
    ).rejects.toThrow(/not verified for public commercial use/i);

    const verified = await verifyMediaRights(
      completeUpload._id,
      {
        status: "VERIFIED",
        verificationNotes: "Original fixture rights confirmed for tests.",
      },
      actor
    );
    expect(verified.verificationStatus).toBe("VERIFIED");

    const published = await transitionProductStatus(draft._id, "PUBLISHED", actor);
    expect(published.status).toBe("PUBLISHED");

    const edited = await updateMediaMetadata(
      completeUpload._id,
      { source: "Changed fixture source" },
      actor
    );
    expect(edited.verificationStatus).toBe("PENDING");

    const blockedDraft = await createProduct(
      completeProductInput(cat._id, completeUpload._id, {
        name: "Second Reading Lamp",
      }),
      actor
    );
    await expect(
      transitionProductStatus(blockedDraft._id, "PUBLISHED", actor)
    ).rejects.toBeInstanceOf(ValidationError);
  });

  it("allows rejecting unverified or non-commercial rights records", async () => {
    const completeUpload = await uploadCompleteRightsImage("rejectable.png");
    const rejected = await verifyMediaRights(
      completeUpload._id,
      { status: "REJECTED", verificationNotes: "Rights could not be confirmed." },
      actor
    );
    expect(rejected.verificationStatus).toBe("REJECTED");
    expect(rejected.verifiedBy).not.toBeNull();
  });
});

describe("database-backed Amazon readiness snapshot", () => {
  it("reports actual counts, excludes sample content, and surfaces genuine gaps", async () => {
    await getOrCreateSiteSettings();
    const initial = await getAmazonReadinessSnapshot();
    expect(initial.overallStatus).toBe("NOT_READY");
    expect(initial.contentCounts.genuinePublishedProducts).toBe(0);
    expect(initial.contentCounts.focusCategoriesConfigured).toBe(0);
    expect(initial.targets.find((t) => t.id === "products")?.current).toBe(0);
    expect(initial.blockers.length).toBeGreaterThan(0);
    expect(initial.disclaimer).toMatch(/does not predict/i);

    const starterCategories = await Promise.all(
      [
        { name: "Books", slug: "books", order: 10 },
        { name: "Gifts", slug: "gifts", order: 20 },
        { name: "Home Decor", slug: "home-decor", order: 30 },
      ].map((item) =>
        createCategory(
          {
            name: item.name,
            slug: item.slug,
            description:
              "Draft focus category awaiting genuine original editorial content.",
            imageId: null,
            parentCategoryId: null,
            displayOrder: item.order,
            isActive: false,
            showInNavigation: false,
            featured: false,
            seo: { title: item.name, description: "Draft category." },
          },
          actor
        )
      )
    );
    const books = starterCategories[0];

    const verifiedImage = await verifyMediaRights(
      (await uploadCompleteRightsImage("readiness-genuine.png"))._id,
      { status: "VERIFIED", verificationNotes: "Test fixture rights verified." },
      actor
    );

    const draft = await createProduct(
      completeProductInput(books._id, verifiedImage._id),
      actor
    );

    await updateCategory(
      books._id,
      {
        name: "Books",
        slug: "books",
        description:
          "Draft focus category awaiting genuine original editorial content.",
        imageId: null,
        parentCategoryId: null,
        displayOrder: 10,
        isActive: true,
        showInNavigation: false,
        featured: false,
        seo: { title: "Books", description: "Draft category." },
      },
      actor
    );
    await transitionProductStatus(draft._id, "PUBLISHED", actor);

    const withGenuine = await getAmazonReadinessSnapshot();
    expect(withGenuine.contentCounts.genuinePublishedProducts).toBe(1);
    expect(withGenuine.contentCounts.focusCategoriesConfigured).toBe(3);
    expect(withGenuine.contentCounts.focusCategoriesWithPublishedProducts).toBe(
      1
    );
    expect(withGenuine.targets.find((t) => t.id === "products")?.current).toBe(
      1
    );
    expect(
      withGenuine.checks.find((c) => c.id === "media-rights")?.passed
    ).toBe(true);
    expect(
      withGenuine.checks.find((c) => c.id === "product-editorial")?.passed
    ).toBe(true);

    await createProduct(
      completeProductInput(books._id, verifiedImage._id, {
        name: "Sample Readiness Lamp",
        status: "PUBLISHED",
        slug: "sample-readiness-lamp",
      }),
      actor
    );

    const withSample = await getAmazonReadinessSnapshot();
    expect(withSample.contentCounts.genuinePublishedProducts).toBe(1);
    expect(withSample.contentCounts.samplePublishedItems).toBe(1);
    expect(withSample.checks.find((c) => c.id === "sample-content")?.passed).toBe(
      false
    );
    expect(
      withSample.blockers.some(
        (b) =>
          b.category === "Published sample/placeholder content removed" &&
          b.message.includes("sample-")
      )
    ).toBe(true);
    expect(withSample.overallStatus).toBe("NOT_READY");
  });
});
