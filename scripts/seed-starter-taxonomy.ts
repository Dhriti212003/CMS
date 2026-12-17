import "dotenv/config";
import mongoose from "mongoose";
import { connectDB, disconnectDB } from "../src/lib/db";
import { UserModel } from "../src/modules/users/model";
import { CategoryModel } from "../src/modules/categories/model";

interface StarterCategory {
  name: string;
  slug: string;
  description: string;
  seoTitle: string;
  seoDescription: string;
  displayOrder: number;
}

const STARTER_CATEGORIES: StarterCategory[] = [
  {
    name: "Books",
    slug: "books",
    description:
      "Draft starter category for original book recommendations and buying guides. Publish only when genuine, independently researched book entries, verified cover rights, and editorial guidance are ready. No book inventory has been fabricated.",
    seoTitle: "Book Recommendations & Buying Guides",
    seoDescription:
      "Original editorial guidance for choosing books by interest, reading preferences, and purpose.",
    displayOrder: 10,
  },
  {
    name: "Gifts",
    slug: "gifts",
    description:
      "Draft starter category for occasion and recipient-aware gift ideas. Publish only when genuine, independently researched gift recommendations and original guidance are ready. No products or prices have been invented.",
    seoTitle: "Gift Ideas & Buying Guides",
    seoDescription:
      "Practical editorial guidance for choosing thoughtful gifts by occasion, recipient, and budget.",
    displayOrder: 20,
  },
  {
    name: "Home Decor",
    slug: "home-decor",
    description:
      "Draft starter category for practical home decor ideas. Publish only when genuine, independently researched decor recommendations and original guidance are ready. No room makeovers, products, or photographs have been fabricated.",
    seoTitle: "Home Decor Ideas & Buying Guides",
    seoDescription:
      "Everyday editorial guidance for furnishing and styling a home with practical considerations.",
    displayOrder: 30,
  },
];

async function run(): Promise<void> {
  await connectDB();
  const admin = await UserModel.findOne({ role: "SUPER_ADMIN", status: "ACTIVE" })
    .sort({ createdAt: 1 })
    .lean();
  if (!admin) {
    throw new Error("No active Super Admin found. Run `npm run seed:admins` first.");
  }

  let created = 0;
  let updated = 0;
  for (const starter of STARTER_CATEGORIES) {
    const existing = await CategoryModel.findOne({ slug: starter.slug });
    if (existing) {
      existing.name = starter.name;
      existing.description = existing.description?.trim()
        ? existing.description
        : starter.description;
      existing.isActive = false;
      existing.showInNavigation = false;
      existing.featured = false;
      existing.displayOrder = starter.displayOrder;
      existing.seo = {
        title: existing.seo?.title || starter.seoTitle,
        description: existing.seo?.description || starter.seoDescription,
      };
      existing.updatedBy = new mongoose.Types.ObjectId(admin._id);
      await existing.save();
      updated += 1;
      continue;
    }

    await CategoryModel.create({
      name: starter.name,
      slug: starter.slug,
      description: starter.description,
      imageId: null,
      parentCategoryId: null,
      displayOrder: starter.displayOrder,
      isActive: false,
      showInNavigation: false,
      featured: false,
      seo: {
        title: starter.seoTitle,
        description: starter.seoDescription,
      },
      createdBy: new mongoose.Types.ObjectId(admin._id),
      updatedBy: new mongoose.Types.ObjectId(admin._id),
    });
    created += 1;
  }

  console.log(
    `Starter taxonomy ready: created=${created}, updated=${updated}. Books, Gifts, and Home Decor remain inactive drafts until genuine published products exist.`
  );
}

run()
  .catch((err) => {
    console.error(
      "Failed to seed starter taxonomy:",
      err instanceof Error ? err.message : err
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
