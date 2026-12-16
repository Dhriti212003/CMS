import type { Metadata } from "next";
import { FolderOpen } from "lucide-react";
import { listActiveCategories } from "@/modules/categories/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { CategoryCard } from "@/components/public/category-card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Browse Categories",
    description:
      "Explore curated everyday essentials organized by space, routine, and lifestyle category.",
    pathname: "/categories",
    siteName: settings.siteName,
  });
}

export default async function CategoriesPage() {
  const categories = await listActiveCategories();
  const topCategories = categories.filter((c) => !c.parentCategoryId);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Categories" }]} />
      <div className="mb-8">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Categories
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
          Browse active product spaces curated for desks, study setups, kitchens, travel, and home organization.
        </p>
      </div>

      {topCategories.length === 0 ? (
        <EmptyState
          icon={<FolderOpen className="h-5 w-5" />}
          title="No active categories yet"
          description="Categories published by the editorial team will appear here."
          actionHref="/products"
          actionLabel="Browse all finds"
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {topCategories.map((cat) => (
            <CategoryCard key={cat._id} category={cat} />
          ))}
        </div>
      )}
    </div>
  );
}
