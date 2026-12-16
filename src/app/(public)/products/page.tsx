import Link from "next/link";
import type { Metadata } from "next";
import { PackageSearch } from "lucide-react";
import { listPublicProducts } from "@/modules/products/service";
import { listActiveCategories } from "@/modules/categories/service";
import { listPublicCollections } from "@/modules/collections/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { ProductCard } from "@/components/public/product-card";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { EmptyState } from "@/components/shared/empty-state";
import { Breadcrumbs } from "@/components/public/breadcrumbs";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "All Curated Finds",
    description:
      "Browse thoughtfully curated everyday essentials across desk, study, home organization, and lifestyle categories.",
    pathname: "/products",
    siteName: settings.siteName,
  });
}

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const [productsRes, categories, collectionsRes, siteData] = await Promise.all([
    listPublicProducts({
      search: sp.q,
      categorySlug: sp.category,
      subcategorySlug: sp.subcategory,
      collectionSlug: sp.collection,
      tag: sp.tag,
      sort: sp.sort || "newest",
      page: sp.page,
      pageSize: 12,
    }),
    listActiveCategories(),
    listPublicCollections({ pageSize: 30 }),
    getPublicSiteSettings(),
  ]);

  const affiliateEnabled = siteData.settings.affiliateSettings.affiliateEnabled;
  const ctaLabel = siteData.settings.affiliateSettings.ctaLabel;
  const hasFilters = Boolean(
    sp.q || sp.category || sp.subcategory || sp.collection || sp.tag || sp.sort
  );

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (sp.q) params.set("q", sp.q);
    if (sp.category) params.set("category", sp.category);
    if (sp.subcategory) params.set("subcategory", sp.subcategory);
    if (sp.collection) params.set("collection", sp.collection);
    if (sp.tag) params.set("tag", sp.tag);
    if (sp.sort) params.set("sort", sp.sort);
    params.set("page", String(nextPage));
    return `/products?${params.toString()}`;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "All Finds" }]} />

      <div className="mb-8">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Curated Everyday Finds
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
          Useful, aesthetic, and practical products researched for everyday routines.
        </p>
      </div>

      {/* Filter Controls */}
      <form
        method="GET"
        action="/products"
        className="mb-8 grid gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="search"
          name="q"
          defaultValue={sp.q || ""}
          placeholder="Search finds..."
          aria-label="Search finds"
          className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
        />

        <select
          name="category"
          defaultValue={sp.category || ""}
          aria-label="Filter by category"
          className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat._id} value={cat.slug}>
              {cat.name}
            </option>
          ))}
        </select>

        <select
          name="collection"
          defaultValue={sp.collection || ""}
          aria-label="Filter by collection"
          className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
        >
          <option value="">All collections</option>
          {collectionsRes.items.map((col) => (
            <option key={col._id} value={col.slug}>
              {col.title}
            </option>
          ))}
        </select>

        <select
          name="sort"
          defaultValue={sp.sort || "newest"}
          aria-label="Sort products"
          className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm"
        >
          <option value="newest">Recently added</option>
          <option value="oldest">Oldest first</option>
          <option value="az">Alphabetical A–Z</option>
          <option value="za">Alphabetical Z–A</option>
          <option value="featured">Featured</option>
        </select>

        <div className="flex gap-2">
          <button
            type="submit"
            className="flex-1 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            Apply
          </button>
          {hasFilters && (
            <Link
              href="/products"
              className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] px-3 text-sm hover:bg-[var(--bg-surface)]"
            >
              Clear
            </Link>
          )}
        </div>
      </form>

      {/* Results Count */}
      <p className="mb-4 text-sm text-[var(--text-muted)]">
        Showing{" "}
        <span className="font-medium text-[var(--text-primary)]">
          {productsRes.items.length}
        </span>{" "}
        of{" "}
        <span className="font-medium text-[var(--text-primary)]">
          {productsRes.pagination.totalRecords}
        </span>{" "}
        curated finds
        {sp.tag ? ` tagged "${sp.tag}"` : ""}
      </p>

      {productsRes.items.length === 0 ? (
        <EmptyState
          icon={<PackageSearch className="h-5 w-5" />}
          title="No matching finds"
          description="Try clearing your filters or searching with a broader term."
          actionHref="/products"
          actionLabel="Reset filters"
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {productsRes.items.map((product) => (
            <ProductCard
              key={product._id}
              product={product}
              affiliateEnabled={affiliateEnabled}
              ctaLabel={ctaLabel}
            />
          ))}
        </div>
      )}

      <PaginationControls
        pagination={productsRes.pagination}
        buildHref={buildPageHref}
      />
    </div>
  );
}
