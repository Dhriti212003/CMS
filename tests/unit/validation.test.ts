import { describe, expect, it } from "vitest";
import { productPayloadSchema } from "@/modules/products/validation";
import { categoryPayloadSchema } from "@/modules/categories/validation";
import { collectionPayloadSchema } from "@/modules/collections/validation";
import { articlePayloadSchema } from "@/modules/articles/validation";
import { updateAffiliateSettingsSchema } from "@/modules/settings/validation";
import { changePasswordSchema, updateProfileSchema } from "@/modules/users/validation";
import { updateMediaSchema } from "@/modules/media/validation";
import { updateProductAffiliateSchema } from "@/modules/affiliate/service";

const validId = "507f1f77bcf86cd799439011";

describe("validation schemas", () => {
  it("accepts a valid product without an affiliate URL", () => {
    const parsed = productPayloadSchema.safeParse({
      name: "Bamboo Desk Organizer",
      shortDescription: "Keeps stationery and cables neat on a small desk.",
      description: "A compact organizer that keeps stationery, cables, and notes in one reachable spot on your desk.",
      categoryId: validId,
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.affiliate.url).toBe("");
      expect(parsed.data.affiliate.isActive).toBe(false);
      expect(parsed.data.status).toBeUndefined();
    }
  });

  it("rejects a product with a short name, short description, or invalid category", () => {
    expect(
      productPayloadSchema.safeParse({
        name: "A",
        shortDescription: "Too short",
        description: "Long enough description for a valid product record here.",
        categoryId: validId,
      }).success
    ).toBe(false);

    expect(
      productPayloadSchema.safeParse({
        name: "Valid Product",
        shortDescription: "This description is long enough to pass validation.",
        description: "This detailed description is definitely long enough to pass validation checks.",
        categoryId: "not-an-object-id",
      }).success
    ).toBe(false);
  });

  it("rejects non-Amazon affiliate URLs and accepts HTTPS Amazon URLs", () => {
    const base = {
      name: "Valid Product",
      shortDescription: "This description is long enough to pass validation.",
      description: "This detailed description is definitely long enough to pass validation checks.",
      categoryId: validId,
    };
    expect(
      productPayloadSchema.safeParse({ ...base, affiliate: { url: "https://example.com/item", isActive: true } }).success
    ).toBe(false);
    expect(
      productPayloadSchema.safeParse({ ...base, affiliate: { url: "http://www.amazon.in/dp/B000000000", isActive: true } }).success
    ).toBe(false);
    expect(
      productPayloadSchema.safeParse({ ...base, affiliate: { url: "https://javascript:alert(1)", isActive: true } }).success
    ).toBe(false);
    expect(
      productPayloadSchema.safeParse({ ...base, affiliate: { url: "https://www.amazon.in/dp/B000000000?tag=demo-21", isActive: true } }).success
    ).toBe(true);
  });

  it("validates category parent references and defaults", () => {
    const valid = categoryPayloadSchema.safeParse({ name: "Desk Essentials" });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.isActive).toBe(true);
      expect(valid.data.showInNavigation).toBe(true);
    }
    expect(categoryPayloadSchema.safeParse({ name: "X" }).success).toBe(false);
    expect(
      categoryPayloadSchema.safeParse({ name: "Desk Essentials", parentCategoryId: "bad-id" }).success
    ).toBe(false);
  });

  it("validates collection status and product id list", () => {
    const valid = collectionPayloadSchema.safeParse({
      title: "Dream Desk Setup",
      productIds: [validId],
      status: "PUBLISHED",
    });
    expect(valid.success).toBe(true);
    expect(
      collectionPayloadSchema.safeParse({ title: "Dream Desk Setup", status: "ONLINE" }).success
    ).toBe(false);
    expect(
      collectionPayloadSchema.safeParse({ title: "Dream Desk Setup", productIds: ["nope"] }).success
    ).toBe(false);
  });

  it("requires meaningful article excerpt and content", () => {
    expect(
      articlePayloadSchema.safeParse({
        title: "Desk Guide",
        excerpt: "Short excerpt that is long enough.",
        content: "<p>This content is long enough to pass validation.</p>",
      }).success
    ).toBe(true);
    expect(
      articlePayloadSchema.safeParse({ title: "Desk Guide", excerpt: "tiny", content: "tiny" }).success
    ).toBe(false);
  });

  it("validates password changes with strength and confirmation rules", () => {
    const good = changePasswordSchema.safeParse({
      currentPassword: "OldPassword1",
      newPassword: "NewPassword1",
      confirmPassword: "NewPassword1",
    });
    expect(good.success).toBe(true);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1",
        newPassword: "weak",
        confirmPassword: "weak",
      }).success
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "OldPassword1",
        newPassword: "NewPassword1",
        confirmPassword: "MismatchPassword1",
      }).success
    ).toBe(false);

    expect(
      changePasswordSchema.safeParse({
        currentPassword: "SamePassword1",
        newPassword: "SamePassword1",
        confirmPassword: "SamePassword1",
      }).success
    ).toBe(false);
  });

  it("validates profile name updates", () => {
    expect(updateProfileSchema.safeParse({ name: "Editorial Lead" }).success).toBe(true);
    expect(updateProfileSchema.safeParse({ name: "A" }).success).toBe(false);
  });

  it("validates affiliate settings and per-product affiliate payloads", () => {
    expect(
      updateAffiliateSettingsSchema.safeParse({
        affiliateEnabled: false,
        disclosureShort: "As an Amazon Associate I earn from qualifying purchases.",
        ctaLabel: "View on Amazon",
      }).success
    ).toBe(true);

    expect(updateProductAffiliateSchema.safeParse({ url: "https://amzn.to/abc123", isActive: true }).success).toBe(
      true
    );
    expect(updateProductAffiliateSchema.safeParse({ url: "https://evil-amazon.in/x", isActive: true }).success).toBe(
      false
    );
  });

  it("validates media metadata updates", () => {
    expect(updateMediaSchema.safeParse({ altText: "A wooden desk organizer" }).success).toBe(true);
    expect(updateMediaSchema.safeParse({ altText: "x".repeat(400) }).success).toBe(false);
  });
});
