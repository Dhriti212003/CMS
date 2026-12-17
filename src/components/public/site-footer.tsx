import Link from "next/link";
import type { SerializedCategory } from "@/modules/categories/service";
import type { SerializedSiteSettings } from "@/modules/settings/service";

export function SiteFooter({
  settings,
  categories,
}: {
  settings: SerializedSiteSettings;
  categories: SerializedCategory[];
}) {
  const year = new Date().getFullYear();
  const copyright = (
    settings.copyrightText || `© ${year} ${settings.siteName}`
  ).replace("{year}", String(year));

  const socialEntries = [
    { label: "Pinterest", href: settings.socialLinks.pinterest },
    { label: "Instagram", href: settings.socialLinks.instagram },
    { label: "YouTube", href: settings.socialLinks.youtube },
    { label: "X", href: settings.socialLinks.x },
  ].filter((s) => Boolean(s.href));

  return (
    <footer className="mt-20 border-t border-[var(--border-hairline)] bg-[var(--bg-surface)]/70">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="space-y-3">
            <Link href="/" className="font-serif text-xl font-semibold">
              {settings.siteName}
            </Link>
            <p className="text-sm leading-relaxed text-[var(--text-muted)]">
              {settings.siteDescription}
            </p>
            {socialEntries.length > 0 && (
              <div className="flex flex-wrap gap-3 pt-1 text-xs font-medium">
                {socialEntries.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 py-1 text-[var(--text-primary)] hover:border-[var(--accent-primary)]"
                  >
                    {s.label}
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Explore */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)]">
              Explore
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/products" className="hover:text-[var(--accent-primary)]">
                  All Finds
                </Link>
              </li>
              <li>
                <Link href="/categories" className="hover:text-[var(--accent-primary)]">
                  Categories
                </Link>
              </li>
              <li>
                <Link href="/collections" className="hover:text-[var(--accent-primary)]">
                  Collections
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-[var(--accent-primary)]">
                  Buying Guides
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-[var(--accent-primary)]">
                  Search
                </Link>
              </li>
            </ul>
          </div>

          {/* Categories */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)]">
              Categories
            </h3>
            {categories.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--text-muted)]">
                Categories added in CMS appear here automatically.
              </p>
            ) : (
              <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
                {categories.slice(0, 6).map((cat) => (
                  <li key={cat._id}>
                    <Link
                      href={`/categories/${cat.slug}`}
                      className="hover:text-[var(--accent-primary)]"
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Trust & Legal */}
          <div>
            <h3 className="font-sans text-sm font-semibold text-[var(--text-primary)]">
              Trust & Policies
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-[var(--text-muted)]">
              <li>
                <Link href="/about" className="hover:text-[var(--accent-primary)]">
                  About Us
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-[var(--accent-primary)]">
                  Contact
                </Link>
              </li>
              <li>
                <Link
                  href="/methodology"
                  className="hover:text-[var(--accent-primary)]"
                >
                  Editorial Methodology
                </Link>
              </li>
              <li>
                <Link
                  href="/affiliate-disclosure"
                  className="hover:text-[var(--accent-primary)]"
                >
                  Affiliate Disclosure
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy-policy"
                  className="hover:text-[var(--accent-primary)]"
                >
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link
                  href="/terms-and-conditions"
                  className="hover:text-[var(--accent-primary)]"
                >
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-[var(--border-hairline)] pt-6 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>{copyright}</p>
          {settings.affiliateSettings.affiliateEnabled && (
            <p>{settings.affiliateSettings.disclosureShort}</p>
          )}
        </div>
      </div>
    </footer>
  );
}
