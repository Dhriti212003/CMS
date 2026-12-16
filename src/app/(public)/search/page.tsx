import type { Metadata } from "next";
import Link from "next/link";
import { Search as SearchIcon, FolderOpen, Layers, BookOpen } from "lucide-react";
import { performGlobalSearch } from "@/modules/search/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { SEARCH_CONSTRAINTS } from "@/config/constants";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ProductCard } from "@/components/public/product-card";
import { CategoryCard } from "@/components/public/category-card";
import { CollectionCard } from "@/components/public/collection-card";
import { ArticleCard } from "@/components/public/article-card";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Search",
    description:
      "Search curated products, collections, categories, and buying guides.",
    pathname: "/search",
    siteName: settings.siteName,
    noIndex: true,
  });
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const rawQuery = (sp.q ?? "").trim().slice(0, SEARCH_CONSTRAINTS.MAX_QUERY_LENGTH);
  const [results, settingsData] = await Promise.all([
    performGlobalSearch({ q: rawQuery, page: sp.page }),
    getPublicSiteSettings(),
  ]);
  const { settings } = settingsData;
  const affiliateEnabled = settings.affiliateSettings.affiliateEnabled;
  const ctaLabel = settings.affiliateSettings.ctaLabel;

  function buildPageHref(nextPage: number) {
    const p = new URLSearchParams();
    if (rawQuery) p.set("q", rawQuery);
    p.set("page", String(nextPage));
    return `/search?${p.toString()}`;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Search" }]} />

      <div className="mb-8 max-w-2xl">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">Search</h1>
        <p className="mt-2 text-sm text-[var(--text-muted)] sm:text-base">
          Find products, categories, collections, and buying guides across the site.
        </p>
      </div>

      <form action="/search" method="get" role="search" className="mb-10 flex flex-col gap-2 sm:flex-row">
        <label htmlFor="site-search-input" className="sr-only">
          Search products, collections, and guides
        </label>
        <div className="relative flex-1">
          <SearchIcon
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
            aria-hidden="true"
          />
          <input
            id="site-search-input"
            name="q"
            type="search"
            defaultValue={rawQuery}
            maxLength={SEARCH_CONSTRAINTS.MAX_QUERY_LENGTH}
            placeholder="Try 'desk lamp', 'study', or 'storage'"
            className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-9 pr-3 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="h-11 rounded-lg bg-[var(--accent-primary)] px-5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          Search
        </button>
      </form>

      {!rawQuery ? (
        <EmptyState
          icon={<SearchIcon className="h-5 w-5" />}
          title="Start with a keyword"
          description="Search by product name, category, collection, or buying guide topic."
          actionHref="/products"
          actionLabel="Browse all finds"
        />
      ) : results.totalResults === 0 ? (
        <EmptyState
          icon={<SearchIcon className="h-5 w-5" />}
          title={`No results for "${rawQuery}"`}
          description="Try a shorter keyword or browse by category instead."
          actionHref="/categories"
          actionLabel="Browse categories"
        />
      ) : (
        <div className="space-y-12">
          <p className="text-sm text-[var(--text-muted)]">
            {results.totalResults} result{results.totalResults === 1 ? "" : "s"} for{" "}
            <span className="font-medium text-[var(--text-primary)]">
              &ldquo;{rawQuery}&rdquo;
            </span>
          </p>

          {results.products.length > 0 && (
            <section>
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h2 className="font-serif text-2xl font-semibold">
                  Products{" "}
                  <span className="text-base font-normal text-[var(--text-muted)]">
                    ({results.totalProducts})
                  </span>
                </h2>
                <Link
                  href={`/products?search=${encodeURIComponent(rawQuery)}`}
                  className="text-sm font-medium text-[var(--accent-primary)] hover:underline"
                >
                  View all in products
                </Link>
              </div>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                {results.products.map((product) => (
                  <ProductCard
                    key={product._id}
                    product={product}
                    affiliateEnabled={affiliateEnabled}
                    ctaLabel={ctaLabel}
                  />
                ))}
              </div>
              <PaginationControls
                pagination={results.productPagination}
                buildHref={buildPageHref}
              />
            </section>
          )}

          {results.categories.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl font-semibold">
                <FolderOpen className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
                Categories
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {results.categories.map((category) => (
                  <CategoryCard key={category._id} category={category} />
                ))}
              </div>
            </section>
          )}

          {results.collections.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl font-semibold">
                <Layers className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
                Collections
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {results.collections.map((collection) => (
                  <CollectionCard key={collection._id} collection={collection} />
                ))}
              </div>
            </section>
          )}

          {results.articles.length > 0 && (
            <section>
              <h2 className="mb-4 flex items-center gap-2 font-serif text-2xl font-semibold">
                <BookOpen className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
                Buying guides
              </h2>
              <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {results.articles.map((article) => (
                  <ArticleCard key={article._id} article={article} />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
