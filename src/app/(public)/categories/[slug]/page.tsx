import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getActiveCategoryBySlug } from "@/modules/categories/service";
import { listPublicProducts } from "@/modules/products/service";
import { listPublicCollections } from "@/modules/collections/service";
import { listPublicArticles } from "@/modules/articles/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildBreadcrumbJsonLd, buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ProductCard } from "@/components/public/product-card";
import { CollectionCard } from "@/components/public/collection-card";
import { ArticleCard } from "@/components/public/article-card";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const [data, siteData] = await Promise.all([
    getActiveCategoryBySlug(slug),
    getPublicSiteSettings(),
  ]);
  if (!data) return { title: "Category not found" };

  return buildPageMetadata({
    title: data.category.seo.title || data.category.name,
    description:
      data.category.seo.description ||
      data.category.description ||
      `Curated finds in ${data.category.name}.`,
    pathname: `/categories/${data.category.slug}`,
    imageUrl: data.category.imageUrl,
    siteName: siteData.settings.siteName,
  });
}

export default async function CategoryDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [catData, siteData] = await Promise.all([
    getActiveCategoryBySlug(slug),
    getPublicSiteSettings(),
  ]);

  if (!catData) {
    notFound();
  }

  const { category, subcategories } = catData;
  const [productsRes, articlesRes, collectionsRes] = await Promise.all([
    listPublicProducts({
      categorySlug: category.slug,
      subcategorySlug: sp.subcategory,
      search: sp.q,
      sort: sp.sort || "newest",
      page: sp.page,
      pageSize: 12,
    }),
    listPublicArticles({ categorySlug: category.slug, pageSize: 3 }),
    listPublicCollections({ pageSize: 6 }),
  ]);

  const affiliateEnabled = siteData.settings.affiliateSettings.affiliateEnabled;
  const ctaLabel = siteData.settings.affiliateSettings.ctaLabel;

  function buildPageHref(nextPage: number) {
    const p = new URLSearchParams();
    if (sp.q) p.set("q", sp.q);
    if (sp.subcategory) p.set("subcategory", sp.subcategory);
    if (sp.sort) p.set("sort", sp.sort);
    p.set("page", String(nextPage));
    return `/categories/${category.slug}?${p.toString()}`;
  }

  const breadcrumbJsonLd = buildBreadcrumbJsonLd([
    { name: "Home", pathname: "/" },
    { name: "Categories", pathname: "/categories" },
    { name: category.name, pathname: `/categories/${category.slug}` },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />

      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Breadcrumbs
          items={[
            { label: "Home", href: "/" },
            { label: "Categories", href: "/categories" },
            { label: category.name },
          ]}
        />

        <div className="mb-10 grid gap-6 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
          <div className="space-y-3 lg:col-span-8">
            <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
              {category.name}
            </h1>
            {category.description && (
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                {category.description}
              </p>
            )}
            {subcategories.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                <Link
                  href={`/categories/${category.slug}`}
                  className={`rounded-full border px-3 py-1 text-xs font-medium ${
                    !sp.subcategory
                      ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                      : "border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
                  }`}
                >
                  All {category.name}
                </Link>
                {subcategories.map((sub) => (
                  <Link
                    key={sub._id}
                    href={`/categories/${category.slug}?subcategory=${encodeURIComponent(
                      sub.slug
                    )}`}
                    className={`rounded-full border px-3 py-1 text-xs font-medium ${
                      sp.subcategory === sub.slug
                        ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                        : "border-[var(--border-hairline)] hover:bg-[var(--bg-surface)]"
                    }`}
                  >
                    {sub.name}
                  </Link>
                ))}
              </div>
            )}
          </div>
          {category.imageUrl && (
            <div className="aspect-[16/10] overflow-hidden rounded-xl bg-[var(--bg-surface)] lg:col-span-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={category.imageUrl}
                alt={category.name}
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>

        {/* Category Search & Sort */}
        <form
          method="GET"
          action={`/categories/${category.slug}`}
          className="mb-6 flex flex-wrap gap-3"
        >
          {sp.subcategory && (
            <input type="hidden" name="subcategory" value={sp.subcategory} />
          )}
          <input
            type="search"
            name="q"
            defaultValue={sp.q || ""}
            placeholder={`Search in ${category.name}...`}
            className="h-10 min-w-[220px] flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
          />
          <select
            name="sort"
            defaultValue={sp.sort || "newest"}
            className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
          >
            <option value="newest">Recently added</option>
            <option value="oldest">Oldest first</option>
            <option value="az">Alphabetical A–Z</option>
            <option value="za">Alphabetical Z–A</option>
            <option value="featured">Featured</option>
          </select>
          <button
            type="submit"
            className="h-10 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-white"
          >
            Filter
          </button>
        </form>

        {productsRes.items.length === 0 ? (
          <EmptyState
            title={`No published finds in ${category.name} yet`}
            description="Check back soon or browse other curated categories."
            actionHref="/products"
            actionLabel="Browse all finds"
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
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

        {articlesRes.items.length > 0 && (
          <section className="mt-16">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Related buying guides
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {articlesRes.items.map((art) => (
                <ArticleCard key={art._id} article={art} />
              ))}
            </div>
          </section>
        )}

        {collectionsRes.items.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-6 font-serif text-2xl font-semibold">
              Explore curated collections
            </h2>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {collectionsRes.items.slice(0, 3).map((col) => (
                <CollectionCard key={col._id} collection={col} />
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
