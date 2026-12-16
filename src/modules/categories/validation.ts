import { z } from "zod";

const objectIdOrEmpty = z
  .string()
  .trim()
  .refine((v) => v === "" || /^[0-9a-fA-F]{24}$/.test(v), {
    message: "Invalid reference ID.",
  })
  .optional()
  .nullable();

export const categoryPayloadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Category name must be at least 2 characters.")
    .max(100, "Category name cannot exceed 100 characters."),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters.")
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers, and hyphens.")
    .optional(),
  description: z.string().trim().max(1000).default(""),
  imageId: objectIdOrEmpty,
  parentCategoryId: objectIdOrEmpty,
  displayOrder: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
  showInNavigation: z.boolean().default(true),
  featured: z.boolean().default(false),
  seo: z
    .object({
      title: z.string().trim().max(160).default(""),
      description: z.string().trim().max(320).default(""),
    })
    .default({ title: "", description: "" }),
});

export type CategoryPayloadInput = z.infer<typeof categoryPayloadSchema>;
