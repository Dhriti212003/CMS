import Link from "next/link";
import type { Metadata } from "next";
import { ShieldCheck, Sparkles, BookOpenCheck } from "lucide-react";
import { getHomepagePublicData } from "@/modules/settings/service";
import {
  buildOrganizationJsonLd,
  buildPageMetadata,
  buildWebSiteJsonLd,
} from "@/lib/seo";
import { SectionHeading } from "@/components/public/section-heading";
import { CategoryCard } from "@/components/public/category-card";
import { CollectionCard } from "@/components/public/collection-card";
import { ProductCard } from "@/components/public/product-card";
import { ArticleCard } from "@/components/public/article-card";
import { EmptyState } from "@/components/shared/empty-state";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getHomepagePublicData();
  return buildPageMetadata({
    title: settings.seoDefaults.title || settings.siteName,
    description: settings.seoDefaults.description || settings.siteDescription,
    pathname: "/",
    imageUrl: settings.seoDefaults.socialImageUrl,
    siteName: settings.siteName,
  });
}

export default async function HomePage() {
  const { settings, sections } = await getHomepagePublicData();
  const affiliateEnabled = settings.affiliateSettings.affiliateEnabled;
  const ctaLabel = settings.affiliateSettings.ctaLabel;

  const orgJsonLd = buildOrganizationJsonLd({
    siteName: settings.siteName,
    description: settings.siteDescription,
    logoUrl: settings.logoUrl,
    socialUrls: Object.values(settings.socialLinks).filter(Boolean),
  });
  const webSiteJsonLd = buildWebSiteJsonLd(settings.siteName);

  const hasAnyCatalogContent = sections.some(
    (s) =>
      (s.products && s.products.length > 0) ||
      (s.categories && s.categories.length > 0) ||
      (s.collections && s.collections.length > 0) ||
      (s.articles && s.articles.length > 0)
  );

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(orgJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(webSiteJsonLd) }}
      />

      <div className="space-y-16 pb-8">
        {sections.map((section) => {
          const { config } = section;

          if (config.type === "HERO") {
            return (
              <section
                key={config.id}
                className="border-b border-[var(--border-hairline)] bg-[var(--bg-surface)]/55"
              >
                <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:py-16">
                  <div className="space-y-5 lg:col-span-7">
                    <h1 className="font-serif text-3xl font-semibold leading-tight tracking-tight text-[var(--text-primary)] sm:text-5xl">
                      {config.heading}
                    </h1>
                    <p className="max-w-xl text-base leading-relaxed text-[var(--text-muted)] sm:text-lg">
                      {config.description}
                    </p>
                    <div className="flex flex-wrap gap-3 pt-1">
                      {config.ctaText && config.ctaHref && (
                        <Link
                          href={config.ctaHref}
                          className="inline-flex items-center rounded-lg bg-[var(--accent-primary)] px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-[var(--accent-primary-hover)]"
                        >
                          {config.ctaText}
                        </Link>
                      )}
                      {config.secondaryCtaText && config.secondaryCtaHref && (
                        <Link
                          href={config.secondaryCtaHref}
                          className="inline-flex items-center rounded-lg border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-5 py-3 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-surface)]"
                        >
                          {config.secondaryCtaText}
                        </Link>
                      )}
                    </div>
                  </div>

                  <div className="lg:col-span-5">
                    {config.imageUrl ? (
                      <div className="aspect-[4/3] overflow-hidden rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] shadow-sm">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={config.imageUrl}
                          alt={config.heading}
                          className="h-full w-full object-cover"
                        />
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
                        <div className="rounded-xl bg-[var(--bg-surface)] p-4">
                          <Sparkles className="h-5 w-5 text-[var(--accent-primary)]" />
                          <p className="mt-3 font-serif text-base font-semibold">
                            Curated Everyday Utility
                          </p>
                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            Desk, study, hostel, and home organization essentials.
                          </p>
                        </div>
                        <div className="rounded-xl bg-[var(--bg-surface)] p-4">
                          <BookOpenCheck className="h-5 w-5 text-[var(--accent-secondary)]" />
                          <p className="mt-3 font-serif text-base font-semibold">
                            Honest Buying Notes
                          </p>
                          <p className="mt-1 text-xs text-[var(--text-muted)]">
                            Clear strengths, trade-offs, and who each item suits.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </section>
            );
          }

          if (
            config.type === "FEATURED_CATEGORIES" &&
            section.categories &&
            section.categories.length > 0
          ) {
            return (
              <section key={config.id} className="mx-auto max-w-6xl px-4 sm:px-6">
                <SectionHeading
                  title={config.heading}
                  description={config.description}
                  actionLabel={config.ctaText}
                  actionHref={config.ctaHref}
                />
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                  {section.categories.map((cat) => (
                    <CategoryCard key={cat._id} category={cat} />
                  ))}
                </div>
              </section>
            );
          }

          if (
            config.type === "FEATURED_COLLECTIONS" &&
            section.collections &&
            section.collections.length > 0
          ) {
            return (
              <section key={config.id} className="mx-auto max-w-6xl px-4 sm:px-6">
                <SectionHeading
                  title={config.heading}
                  description={config.description}
                  actionLabel={config.ctaText}
                  actionHref={config.ctaHref}
                />
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {section.collections.map((col) => (
                    <CollectionCard key={col._id} collection={col} />
                  ))}
                </div>
              </section>
            );
          }

          if (
            (config.type === "FEATURED_PRODUCTS" ||
              config.type === "LATEST_PRODUCTS" ||
              config.type === "TRENDING_PRODUCTS") &&
            section.products &&
            section.products.length > 0
          ) {
            return (
              <section key={config.id} className="mx-auto max-w-6xl px-4 sm:px-6">
                <SectionHeading
                  title={config.heading}
                  description={config.description}
                  actionLabel={config.ctaText}
                  actionHref={config.ctaHref}
                />
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                  {section.products.map((prod) => (
                    <ProductCard
                      key={prod._id}
                      product={prod}
                      affiliateEnabled={affiliateEnabled}
                      ctaLabel={ctaLabel}
                    />
                  ))}
                </div>
              </section>
            );
          }

          if (
            config.type === "BUYING_GUIDES" &&
            section.articles &&
            section.articles.length > 0
          ) {
            return (
              <section key={config.id} className="mx-auto max-w-6xl px-4 sm:px-6">
                <SectionHeading
                  title={config.heading}
                  description={config.description}
                  actionLabel={config.ctaText}
                  actionHref={config.ctaHref}
                />
                <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  {section.articles.map((art) => (
                    <ArticleCard key={art._id} article={art} />
                  ))}
                </div>
              </section>
            );
          }

          if (config.type === "TRUST_SECTION") {
            return (
              <section key={config.id} className="mx-auto max-w-6xl px-4 sm:px-6">
                <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-6 sm:p-10">
                  <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                    <div className="max-w-2xl space-y-3">
                      <div className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-primary)]">
                        <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                        <span>Editorial Transparency</span>
                      </div>
                      <h2 className="font-serif text-2xl font-semibold sm:text-3xl">
                        {config.heading}
                      </h2>
                      <p className="text-sm leading-relaxed text-[var(--text-muted)] sm:text-base">
                        {config.description}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-3">
                      {config.ctaText && config.ctaHref && (
                        <Link
                          href={config.ctaHref}
                          className="rounded-lg bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
                        >
                          {config.ctaText}
                        </Link>
                      )}
                      {config.secondaryCtaText && config.secondaryCtaHref && (
                        <Link
                          href={config.secondaryCtaHref}
                          className="rounded-lg border border-[var(--border-hairline)] px-4 py-2.5 text-sm font-medium hover:bg-[var(--bg-surface)]"
                        >
                          {config.secondaryCtaText}
                        </Link>
                      )}
                    </div>
                  </div>
                </div>
              </section>
            );
          }

          return null;
        })}

        {!hasAnyCatalogContent && (
          <section className="mx-auto max-w-6xl px-4 sm:px-6">
            <EmptyState
              title="Curated finds are on the way"
              description="Our editorial team is adding the first batch of useful everyday products, collections, and buying guides. Super Admins can publish content directly from the CMS dashboard."
              actionHref="/admin/dashboard"
              actionLabel="Open CMS Dashboard"
            />
          </section>
        )}
      </div>
    </>
  );
}
