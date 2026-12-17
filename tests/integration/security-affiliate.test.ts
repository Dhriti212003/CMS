import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { clearTestDatabase, closeTestDatabase, initTestDatabase } from "./helpers";
import type { AuthenticatedAdmin } from "@/lib/authorization";
import { UnauthorizedError, ValidationError } from "@/lib/errors";
import { UserModel } from "@/modules/users/model";
import { changeAdminPassword, getAdminAccount, updateAdminProfile } from "@/modules/users/service";
import {
  buildLoginRateLimitKey,
  checkLoginRateLimit,
  clearLoginRateLimit,
  recordFailedLogin,
} from "@/modules/auth/rate-limit";
import { RateLimitRecordModel } from "@/modules/auth/rate-limit-model";
import {
  getOrCreateSiteSettings,
  updateAffiliateSettings,
  updateHomepageSections,
  updateSiteSettings,
} from "@/modules/settings/service";
import { updateProductAffiliateLink } from "@/modules/affiliate/service";
import { createCategory } from "@/modules/categories/service";
import { createProduct, getPublicProductBySlug } from "@/modules/products/service";
import {
  processAndUploadMedia,
  verifyMediaRights,
  getMediaBinaryForDelivery,
} from "@/modules/media/service";
import type { ProductPayloadInput } from "@/modules/products/validation";

const actor: AuthenticatedAdmin = {
  id: new mongoose.Types.ObjectId().toString(),
  name: "Admin One",
  email: "admin1@test.local",
  role: "SUPER_ADMIN",
  sessionVersion: 1,
  lastLoginAt: null,
};

async function seedUser(password = "InitialPass123") {
  const passwordHash = await bcrypt.hash(password, 12);
  const user = await UserModel.create({
    name: "Admin One",
    email: "admin1@test.local",
    passwordHash,
    role: "SUPER_ADMIN",
    status: "ACTIVE",
    sessionVersion: 1,
  });
  return { user, password };
}

function productInput(categoryId: string, mainImageId: string | null): ProductPayloadInput {
  return {
    name: "Affiliate Test Product",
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
      "Test fixture based on original test notes and stated product specifications.",
    lastReviewedAt: "2026-01-15T00:00:00.000Z",
    shortDescription: "A useful everyday product for testing affiliate readiness.",
    description:
      "A useful everyday product description that is long enough for publishing requirements and explains the original editorial assessment.",
    categoryId,
    subcategoryId: null,
    tags: ["test"],
    mainImageId,
    imageIds: [],
    recommendationReason:
      "An original test fixture recommendation used only to exercise publishing and affiliate eligibility rules.",
    features: ["Test feature"],
    benefits: ["Test benefit"],
    pros: ["Clear test advantage"],
    cons: ["Test limitation to consider"],
    useCases: ["Test use case"],
    targetAudience: ["Test readers"],
    considerations: ["Check test dimensions"],
    affiliate: { url: "", isActive: false },
    featured: false,
    trending: false,
    showOnHomepage: false,
    displayOrder: 0,
    status: "PUBLISHED",
    seo: { title: "", description: "", socialImageId: null },
  };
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

describe("super admin account security", () => {
  it("stores bcrypt hashes, never exposes them in account views, and validates password changes", async () => {
    const { user } = await seedUser();

    const view = await getAdminAccount(user._id.toString());
    expect(view.email).toBe("admin1@test.local");
    expect(JSON.stringify(view)).not.toContain("passwordHash");

    await expect(
      changeAdminPassword(
        user._id.toString(),
        {
          currentPassword: "WrongPassword9",
          newPassword: "NewerPassword123",
          confirmPassword: "NewerPassword123",
        }
      )
    ).rejects.toBeInstanceOf(UnauthorizedError);

    const result = await changeAdminPassword(user._id.toString(), {
      currentPassword: "InitialPass123",
      newPassword: "NewerPassword123",
      confirmPassword: "NewerPassword123",
    });
    expect(result.sessionInvalidated).toBe(true);

    const refreshed = await UserModel.findById(user._id).select("+passwordHash").lean();
    expect(refreshed?.sessionVersion).toBe(2);
    expect(refreshed?.passwordHash).not.toBe("InitialPass123");
    expect(await bcrypt.compare("NewerPassword123", refreshed!.passwordHash)).toBe(true);
    expect(await bcrypt.compare("InitialPass123", refreshed!.passwordHash)).toBe(false);

    const updated = await updateAdminProfile(user._id.toString(), { name: "Lead Editor" });
    expect(updated.name).toBe("Lead Editor");

    const logs = await mongoose.connection
      .collection("activitylogs")
      .find({ resourceType: "ACCOUNT" })
      .toArray();
    expect(logs.some((l) => l.action === "CHANGE_PASSWORD")).toBe(true);
    expect(JSON.stringify(logs)).not.toContain("NewerPassword123");
  });

  it("rate limits repeated failed logins with persisted, expiring records", async () => {
    const key = buildLoginRateLimitKey("admin1@test.local", "127.0.0.1");
    expect((await checkLoginRateLimit(key)).allowed).toBe(true);

    for (let i = 0; i < 10; i++) {
      await recordFailedLogin(key);
    }
    const blocked = await checkLoginRateLimit(key);
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    const record = await RateLimitRecordModel.findOne({ key }).lean();
    expect(record?.attempts).toBe(10);
    expect(record?.expiresAt).toBeInstanceOf(Date);

    await clearLoginRateLimit(key);
    expect((await checkLoginRateLimit(key)).allowed).toBe(true);
  });
});

describe("affiliate readiness and settings", () => {
  it("keeps affiliate functionality off before enrollment and allows configuration after recording enrollment", async () => {
    const cat = await createCategory(
      {
        name: "Tech Accessories",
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

    const initialSettings = await getOrCreateSiteSettings();
    expect(initialSettings.affiliateSettings.affiliateEnabled).toBe(false);
    expect(initialSettings.affiliateSettings.amazonProgramStatus).toBe(
      "NOT_ENROLLED"
    );

    const uploadedImage = await processAndUploadMedia({
      buffer: await (await import("sharp")).default({
        create: { width: 100, height: 100, channels: 3, background: { r: 30, g: 60, b: 50 } },
      })
        .png()
        .toBuffer(),
      originalFileName: "affiliate-product.png",
      mimeType: "image/png",
      title: "Affiliate test fixture image",
      altText: "Affiliate product test fixture",
      source: "Test fixture original artwork",
      creator: "Test fixture creator",
      licenseType: "ORIGINAL_WORK",
      licenseInformation: "Test fixture created for automated tests.",
      commercialUse: "ALLOWED",
      assetType: "ORIGINAL_GRAPHIC",
      actor,
    });
    const image = await verifyMediaRights(
      uploadedImage._id,
      { status: "VERIFIED", verificationNotes: "Test fixture rights verified." },
      actor
    );

    // Product can be published with no affiliate link
    const product = await createProduct(productInput(cat._id, image._id), actor);
    expect(product.affiliate.url).toBe("");
    expect(product.affiliate.isActive).toBe(false);

    // Before enrollment, the truthful configuration keeps affiliate CTAs off
    const truthfulPreEnrollment = await updateAffiliateSettings(
      {
        affiliateEnabled: false,
        amazonProgramStatus: "NOT_ENROLLED",
        disclosureShort:
          "We are not yet enrolled in the Amazon Associates programme. If approved, eligible links may earn a commission at no extra cost to you.",
        ctaLabel: "View on Amazon",
      },
      actor
    );
    expect(truthfulPreEnrollment.affiliateSettings.affiliateEnabled).toBe(false);
    expect(truthfulPreEnrollment.affiliateSettings.amazonProgramStatus).toBe(
      "NOT_ENROLLED"
    );

    // Reject malicious / non-Amazon / non-HTTPS URLs
    await expect(
      updateProductAffiliateLink(
        product._id,
        { url: "https://evil.example.com/item", isActive: true },
        actor
      )
    ).rejects.toBeInstanceOf(ValidationError);
    await expect(
      updateProductAffiliateLink(
        product._id,
        { url: "http://www.amazon.in/dp/B000000000", isActive: true },
        actor
      )
    ).rejects.toBeInstanceOf(ValidationError);

    // A safe Amazon URL still cannot be activated before enrollment is recorded
    await expect(
      updateProductAffiliateLink(
        product._id,
        { url: "https://www.amazon.in/dp/B000000000?tag=fixture-21", isActive: true },
        actor
      )
    ).rejects.toBeInstanceOf(ValidationError);

    // Recording enrollment with the official disclosure allows safe activation
    const enrolled = await updateAffiliateSettings(
      {
        affiliateEnabled: true,
        amazonProgramStatus: "ENROLLED",
        disclosureShort:
          "As an Amazon Associate I earn from qualifying purchases.",
        ctaLabel: "View on Amazon",
      },
      actor
    );
    expect(enrolled.affiliateSettings.affiliateEnabled).toBe(true);
    expect(enrolled.affiliateSettings.amazonProgramStatus).toBe("ENROLLED");

    await updateProductAffiliateLink(
      product._id,
      { url: "https://www.amazon.in/dp/B000000000?tag=fixture-21", isActive: true },
      actor
    );
    const publicProduct = await getPublicProductBySlug(product.slug);
    expect(publicProduct?.affiliate.url).toBe("https://www.amazon.in/dp/B000000000?tag=fixture-21");
    expect(publicProduct?.affiliate.isActive).toBe(true);

    // Deactivating the product link and global flag removes eligibility
    await updateProductAffiliateLink(product._id, { url: "", isActive: false }, actor);
    const cleared = await getPublicProductBySlug(product.slug);
    expect(cleared?.affiliate.url).toBe("");
    expect(cleared?.affiliate.isActive).toBe(false);

    const disabled = await updateAffiliateSettings(
      {
        affiliateEnabled: false,
        amazonProgramStatus: "ENROLLED",
        disclosureShort:
          "As an Amazon Associate I earn from qualifying purchases.",
        ctaLabel: "View on Amazon",
      },
      actor
    );
    expect(disabled.affiliateSettings.affiliateEnabled).toBe(false);
  });

  it("updates homepage sections and site settings with version checks and persistence", async () => {
    const settings = await getOrCreateSiteSettings();

    const updatedHomepage = await updateHomepageSections(
      {
        homepageSections: settings.homepageSections.map((s, idx) => ({
          ...s,
          imageId: s.imageId ?? null,
          enabled: s.type !== "TRUST_SECTION" ? s.enabled : false,
          displayOrder: idx,
        })),
        version: settings.version,
      },
      actor
    );
    expect(updatedHomepage.homepageSections.find((s) => s.type === "TRUST_SECTION")?.enabled).toBe(false);

    // Stale version should be rejected
    await expect(
      updateHomepageSections(
        {
          homepageSections: updatedHomepage.homepageSections.map((s) => ({
            ...s,
            imageId: s.imageId ?? null,
          })),
          version: settings.version,
        },
        actor
      )
    ).rejects.toThrow(/modified|reload/i);

    const updatedSettings = await updateSiteSettings(
      {
        siteName: "Updated Journal",
        siteTagline: settings.siteTagline,
        siteDescription: settings.siteDescription,
        logoId: null,
        faviconId: null,
        contactEmail: "hello@updated.test",
        copyrightText: settings.copyrightText,
        socialLinks: settings.socialLinks,
        navigationSettings: settings.navigationSettings,
        seoDefaults: {
          title: settings.seoDefaults.title,
          description: settings.seoDefaults.description,
          socialImageId: settings.seoDefaults.socialImageId,
          canonicalBaseUrl: settings.seoDefaults.canonicalBaseUrl,
        },
        legalContent: settings.legalContent,
        featureFlags: settings.featureFlags,
        version: updatedHomepage.version,
      },
      actor
    );
    expect(updatedSettings.siteName).toBe("Updated Journal");
    expect(updatedSettings.contactEmail).toBe("hello@updated.test");
  });
});

describe("media access control", () => {
  it("blocks unauthenticated delivery of draft-only media and allows admin preview", async () => {
    const png = await (await import("sharp")).default({
      create: { width: 120, height: 120, channels: 3, background: { r: 20, g: 40, b: 60 } },
    })
      .png()
      .toBuffer();

    const media = await processAndUploadMedia({
      buffer: png,
      originalFileName: "draft-only.png",
      mimeType: "image/png",
      actor,
    });

    await expect(
      getMediaBinaryForDelivery(media._id, { isAdmin: false })
    ).rejects.toThrow(/not found/i);

    const adminPreview = await getMediaBinaryForDelivery(media._id, { isAdmin: true });
    expect(adminPreview.mimeType).toBe("image/webp");
    expect(adminPreview.data.length).toBeGreaterThan(0);
  });
});
