import { z } from "zod";
import { AMAZON_PROGRAM_STATUSES, HOMEPAGE_SECTION_TYPES } from "@/config/constants";
import { isValidExternalHttpsUrl } from "@/lib/utils";

const objectIdString = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid ID format.");

const optionalObjectId = z
  .string()
  .trim()
  .refine((v) => v === "" || /^[0-9a-fA-F]{24}$/.test(v), "Invalid ID format.")
  .optional()
  .nullable();

const optionalExternalUrl = z
  .string()
  .trim()
  .max(400)
  .default("")
  .refine((val) => val === "" || isValidExternalHttpsUrl(val), {
    message: "URL must start with http:// or https://",
  });

export const homepageSectionSchema = z.object({
  id: z.string().trim().min(1).max(60),
  type: z.enum(HOMEPAGE_SECTION_TYPES),
  heading: z.string().trim().max(200).default(""),
  description: z.string().trim().max(1200).default(""),
  enabled: z.boolean().default(true),
  displayOrder: z.coerce.number().int().min(0).max(100),
  imageId: optionalObjectId,
  ctaText: z.string().trim().max(80).default(""),
  ctaHref: z.string().trim().max(300).default(""),
  secondaryCtaText: z.string().trim().max(80).default(""),
  secondaryCtaHref: z.string().trim().max(300).default(""),
  selectedProductIds: z.array(objectIdString).max(24).default([]),
  selectedCategoryIds: z.array(objectIdString).max(24).default([]),
  selectedCollectionIds: z.array(objectIdString).max(16).default([]),
  selectedArticleIds: z.array(objectIdString).max(16).default([]),
});

export const updateHomepageSchema = z.object({
  homepageSections: z.array(homepageSectionSchema).min(1).max(20),
  version: z.number().int().min(1).optional(),
});

export const updateSettingsSchema = z.object({
  siteName: z.string().trim().min(2).max(100),
  siteTagline: z.string().trim().max(200).default(""),
  siteDescription: z.string().trim().max(600).default(""),
  logoId: optionalObjectId,
  faviconId: optionalObjectId,
  contactEmail: z
    .string()
    .trim()
    .email("Enter a valid contact email.")
    .max(160),
  copyrightText: z.string().trim().max(200).default(""),
  socialLinks: z
    .object({
      pinterest: optionalExternalUrl,
      instagram: optionalExternalUrl,
      youtube: optionalExternalUrl,
      x: optionalExternalUrl,
    })
    .default({ pinterest: "", instagram: "", youtube: "", x: "" }),
  navigationSettings: z
    .object({
      visibleCategoryIds: z.array(objectIdString).max(30).default([]),
      footerLinks: z
        .array(
          z.object({
            label: z.string().trim().min(1).max(60),
            href: z.string().trim().min(1).max(200),
          })
        )
        .max(20)
        .default([]),
    })
    .default({ visibleCategoryIds: [], footerLinks: [] }),
  seoDefaults: z
    .object({
      title: z.string().trim().max(160).default(""),
      description: z.string().trim().max(320).default(""),
      socialImageId: optionalObjectId,
      canonicalBaseUrl: optionalExternalUrl,
    })
    .default({
      title: "",
      description: "",
      socialImageId: null,
      canonicalBaseUrl: "http://localhost:3000",
    }),
  legalContent: z
    .object({
      about: z.string().max(50000).default(""),
      contact: z.string().max(30000).default(""),
      privacyPolicy: z.string().max(50000).default(""),
      termsAndConditions: z.string().max(50000).default(""),
      affiliateDisclosure: z.string().max(30000).default(""),
      methodology: z.string().max(40000).default(""),
    })
    .default({
      about: "",
      contact: "",
      privacyPolicy: "",
      termsAndConditions: "",
      affiliateDisclosure: "",
      methodology: "",
    }),
  legalReviewedAt: z
    .string()
    .trim()
    .max(40)
    .optional()
    .nullable()
    .refine(
      (value) => !value || !Number.isNaN(Date.parse(value)),
      "Legal review date is invalid."
    ),
  featureFlags: z
    .object({
      showTrendingSection: z.boolean().default(true),
      showTrustSection: z.boolean().default(true),
      showBuyingGuides: z.boolean().default(true),
    })
    .default({
      showTrendingSection: true,
      showTrustSection: true,
      showBuyingGuides: true,
    }),
  version: z.number().int().min(1).optional(),
});

export const updateAffiliateSettingsSchema = z
  .object({
    affiliateEnabled: z.boolean(),
    amazonProgramStatus: z.enum(AMAZON_PROGRAM_STATUSES).default("NOT_ENROLLED"),
    disclosureShort: z.string().trim().min(10).max(600),
    ctaLabel: z.string().trim().min(2).max(60),
  })
  .superRefine((value, ctx) => {
    if (value.amazonProgramStatus !== "ENROLLED" && value.affiliateEnabled) {
      ctx.addIssue({
        code: "custom",
        path: ["affiliateEnabled"],
        message:
          "Keep affiliate CTAs disabled until the Amazon Associates application has been accepted and approved.",
      });
    }
    if (
      value.amazonProgramStatus !== "ENROLLED" &&
      /as an amazon associate\s+i earn|we earn from qualifying purchases/i.test(
        value.disclosureShort
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["disclosureShort"],
        message:
          "Before enrollment, use future/conditional wording. Do not claim you currently earn from qualifying purchases.",
      });
    }
    if (
      value.amazonProgramStatus === "ENROLLED" &&
      !/as an amazon associate\s+i earn from qualifying purchases/i.test(
        value.disclosureShort
      )
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["disclosureShort"],
        message:
          "After enrollment, include the official statement: As an Amazon Associate I earn from qualifying purchases.",
      });
    }
  });

export const updateAnalyticsSettingsSchema = z.object({
  analyticsEnabled: z.boolean(),
  gaMeasurementId: z
    .string()
    .trim()
    .max(40)
    .refine((v) => v === "" || /^(G|GT|AW)-[A-Z0-9]+$/i.test(v), {
      message: "Enter a valid GA4 Measurement ID (e.g. G-XXXXXXXXXX) or leave blank.",
    }),
  firstPartyCountersEnabled: z.boolean().default(true),
});

export type UpdateHomepageInput = z.infer<typeof updateHomepageSchema>;
export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
export type UpdateAffiliateSettingsInput = z.infer<typeof updateAffiliateSettingsSchema>;
export type UpdateAnalyticsSettingsInput = z.infer<typeof updateAnalyticsSettingsSchema>;
