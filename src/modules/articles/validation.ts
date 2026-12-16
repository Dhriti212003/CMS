import { z } from "zod";
import { CONTENT_STATUSES } from "@/config/constants";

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

export const articlePayloadSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, "Article title must be at least 3 characters.")
    .max(200),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(140)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens.")
    .optional(),
  excerpt: z
    .string()
    .trim()
    .min(15, "Excerpt must be at least 15 characters.")
    .max(500),
  content: z
    .string()
    .min(20, "Article content must be at least 20 characters.")
    .max(100000),
  featuredImageId: optionalObjectId,
  categoryId: optionalObjectId,
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  relatedProductIds: z.array(objectIdString).max(30).default([]),
  relatedCollectionIds: z.array(objectIdString).max(15).default([]),
  featured: z.boolean().default(false),
  status: z.enum(CONTENT_STATUSES).optional(),
  seo: z
    .object({
      title: z.string().trim().max(160).default(""),
      description: z.string().trim().max(320).default(""),
    })
    .default({ title: "", description: "" }),
  version: z.number().int().min(1).optional(),
});

export type ArticlePayloadInput = z.infer<typeof articlePayloadSchema>;
