import Link from "next/link";
import type { Metadata } from "next";
import { BookOpen } from "lucide-react";
import { listPublicArticles } from "@/modules/articles/service";
import { listActiveCategories } from "@/modules/categories/service";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { Breadcrumbs } from "@/components/public/breadcrumbs";
import { ArticleCard } from "@/components/public/article-card";
import { PaginationControls } from "@/components/shared/pagination-controls";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Buying Guides & Editorial Notes",
    description:
      "Practical buying checklists, comparisons, and curated recommendations for everyday essentials.",
    pathname: "/blog",
    siteName: settings.siteName,
  });
}

export default async function BlogPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const [articlesRes, featuredRes, categories] = await Promise.all([
    listPublicArticles({
      categorySlug: sp.category,
      tag: sp.tag,
      page: sp.page,
      pageSize: 9,
    }),
    listPublicArticles({ featuredOnly: true, pageSize: 3 }),
    listActiveCategories(),
  ]);

  function buildPageHref(nextPage: number) {
    const p = new URLSearchParams();
    if (sp.category) p.set("category", sp.category);
    if (sp.tag) p.set("tag", sp.tag);
    p.set("page", String(nextPage));
    return `/blog?${p.toString()}`;
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "Buying Guides" }]} />

      <div className="mb-8">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">
          Buying Guides & Notes
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--text-muted)] sm:text-base">
          In-depth guides and thoughtful comparisons to help you choose useful, long-lasting everyday items.
        </p>
      </div>

      {categories.length > 0 && (
        <div className="mb-8 flex flex-wrap gap-2">
          <Link
            href="/blog"
            className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
              !sp.category
                ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                : "border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]"
            }`}
          >
            All guides
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat._id}
              href={`/blog?category=${encodeURIComponent(cat.slug)}`}
              className={`rounded-full border px-3.5 py-1.5 text-xs font-medium ${
                sp.category === cat.slug
                  ? "border-[var(--accent-primary)] bg-[var(--accent-primary)] text-white"
                  : "border-[var(--border-hairline)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]"
              }`}
            >
              {cat.name}
            </Link>
          ))}
        </div>
      )}

      {!sp.category && !sp.tag && !sp.page && featuredRes.items.length > 0 && (
        <section className="mb-12">
          <h2 className="mb-4 font-serif text-2xl font-semibold">
            Featured guides
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {featuredRes.items.map((art) => (
              <ArticleCard key={art._id} article={art} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-4 font-serif text-2xl font-semibold">
          {sp.category ? "Category guides" : "Latest guides"}
        </h2>
        {articlesRes.items.length === 0 ? (
          <EmptyState
            icon={<BookOpen className="h-5 w-5" />}
            title="No buying guides published yet"
            description="Check back soon for curated buying guides and comparisons."
            actionHref="/products"
            actionLabel="Browse curated finds"
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {articlesRes.items.map((art) => (
              <ArticleCard key={art._id} article={art} />
            ))}
          </div>
        )}
      </section>

      <PaginationControls
        pagination={articlesRes.pagination}
        buildHref={buildPageHref}
      />
    </div>
  );
}
