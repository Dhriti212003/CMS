import { z } from "zod";
import { CONTENT_STATUSES } from "@/config/constants";
import { isValidAmazonAffiliateUrl } from "@/lib/utils";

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

const stringList = z.array(z.string().trim().min(1).max(300)).max(30).default([]);

export const productPayloadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Product name must be at least 2 characters.")
    .max(180),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, and hyphens.")
    .optional(),
  brand: z.string().trim().max(100).default(""),
  shortDescription: z
    .string()
    .trim()
    .min(10, "Short description must be at least 10 characters.")
    .max(360),
  description: z
    .string()
    .trim()
    .min(20, "Detailed description must be at least 20 characters.")
    .max(8000),
  categoryId: objectIdString,
  subcategoryId: optionalObjectId,
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  mainImageId: optionalObjectId,
  imageIds: z.array(objectIdString).max(12).default([]),
  recommendationReason: z.string().trim().max(3000).default(""),
  features: stringList,
  benefits: stringList,
  pros: stringList,
  cons: stringList,
  useCases: stringList,
  targetAudience: stringList,
  considerations: stringList,
  affiliate: z
    .object({
      url: z
        .string()
        .trim()
        .max(1000)
        .default("")
        .refine((val) => val === "" || isValidAmazonAffiliateUrl(val), {
          message:
            "Affiliate URL must be an HTTPS Amazon link (e.g. https://www.amazon.in/... or https://amzn.to/...).",
        }),
      isActive: z.boolean().default(false),
    })
    .default({ url: "", isActive: false }),
  featured: z.boolean().default(false),
  trending: z.boolean().default(false),
  showOnHomepage: z.boolean().default(false),
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  status: z.enum(CONTENT_STATUSES).optional(),
  seo: z
    .object({
      title: z.string().trim().max(160).default(""),
      description: z.string().trim().max(320).default(""),
      socialImageId: optionalObjectId,
    })
    .default({ title: "", description: "", socialImageId: null }),
  version: z.number().int().min(1).optional(),
});

export type ProductPayloadInput = z.infer<typeof productPayloadSchema>;
