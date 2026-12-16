"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, Search, X, ChevronDown } from "lucide-react";
import type { SerializedCategory } from "@/modules/categories/service";

export function SiteHeader({
  siteName,
  logoUrl,
  navCategories,
}: {
  siteName: string;
  logoUrl: string | null;
  navCategories: SerializedCategory[];
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [catMenuOpen, setCatMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    setMobileOpen(false);
    setCatMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (mobileOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) {
      router.push("/search");
      return;
    }
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(`/search?q=${encodeURIComponent(q)}`);
  }

  const topCategories = navCategories.filter((c) => !c.parentCategoryId);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-hairline)] bg-[var(--bg-canvas)]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        {/* Brand */}
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 text-[var(--text-primary)]"
        >
          {logoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={logoUrl}
              alt={`${siteName} logo`}
              className="h-8 w-8 rounded-md object-contain"
            />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-primary)] font-serif text-sm font-semibold text-white"
            >
              {siteName.slice(0, 1).toUpperCase()}
            </span>
          )}
          <span className="truncate font-serif text-xl font-semibold tracking-tight">
            {siteName}
          </span>
        </Link>

        {/* Desktop Nav */}
        <nav
          aria-label="Primary navigation"
          className="hidden items-center gap-6 text-sm font-medium md:flex"
        >
          <Link
            href="/"
            className={`transition-colors hover:text-[var(--accent-primary)] ${
              pathname === "/"
                ? "text-[var(--accent-primary)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            Home
          </Link>

          <Link
            href="/products"
            className={`transition-colors hover:text-[var(--accent-primary)] ${
              pathname.startsWith("/products")
                ? "text-[var(--accent-primary)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            Finds
          </Link>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCatMenuOpen((v) => !v)}
              aria-expanded={catMenuOpen}
              className="inline-flex items-center gap-1 text-[var(--text-primary)] transition-colors hover:text-[var(--accent-primary)]"
            >
              Categories
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {catMenuOpen && (
              <div
                onMouseLeave={() => setCatMenuOpen(false)}
                className="absolute left-0 top-9 z-30 w-64 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-2 shadow-lg"
              >
                <Link
                  href="/categories"
                  className="block rounded-lg px-3 py-2 text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--bg-surface)]"
                >
                  Browse all categories
                </Link>
                {topCategories.length > 0 && (
                  <div className="mt-1 border-t border-[var(--border-hairline)] pt-1">
                    {topCategories.slice(0, 10).map((cat) => (
                      <Link
                        key={cat._id}
                        href={`/categories/${cat.slug}`}
                        className="block rounded-lg px-3 py-1.5 text-sm text-[var(--text-primary)] hover:bg-[var(--bg-surface)]"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <Link
            href="/collections"
            className={`transition-colors hover:text-[var(--accent-primary)] ${
              pathname.startsWith("/collections")
                ? "text-[var(--accent-primary)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            Collections
          </Link>

          <Link
            href="/blog"
            className={`transition-colors hover:text-[var(--accent-primary)] ${
              pathname.startsWith("/blog")
                ? "text-[var(--accent-primary)]"
                : "text-[var(--text-primary)]"
            }`}
          >
            Buying Guides
          </Link>
        </nav>

        {/* Search & Mobile Trigger */}
        <div className="flex items-center gap-2">
          <form
            onSubmit={handleSearchSubmit}
            className="hidden items-center lg:flex"
            role="search"
          >
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search everyday finds..."
                aria-label="Search products and guides"
                className="h-9 w-52 rounded-full border border-[var(--border-hairline)] bg-[var(--bg-elevated)] pl-9 pr-3 text-sm placeholder:text-[var(--text-muted)] focus:w-64 focus:border-[var(--accent-primary)] focus:outline-none transition-all"
              />
            </div>
          </form>

          <button
            type="button"
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Toggle search bar"
            className="rounded-lg p-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface)] lg:hidden"
          >
            <Search className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
            className="rounded-lg p-2 text-[var(--text-primary)] hover:bg-[var(--bg-surface)] md:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Expandable Search Bar for tablet/mobile */}
      {searchOpen && (
        <div className="border-t border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-3 lg:hidden">
          <form onSubmit={handleSearchSubmit} className="mx-auto flex max-w-6xl gap-2" role="search">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search products, collections, guides..."
              aria-label="Search"
              className="h-10 flex-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3 text-sm focus:border-[var(--accent-primary)] focus:outline-none"
            />
            <button
              type="submit"
              className="rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-white"
            >
              Search
            </button>
          </form>
        </div>
      )}

      {/* Accessible Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/45"
            onClick={() => setMobileOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            className="fixed inset-y-0 right-0 z-10 flex w-80 max-w-[88vw] flex-col bg-[var(--bg-canvas)] shadow-xl"
          >
            <div className="flex h-16 items-center justify-between border-b border-[var(--border-hairline)] px-4">
              <span className="font-serif text-lg font-semibold">{siteName}</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close navigation menu"
                className="rounded-lg p-2 hover:bg-[var(--bg-surface)]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 overflow-y-auto p-4 text-base font-medium">
              <Link
                href="/"
                className="block rounded-lg px-3 py-2.5 hover:bg-[var(--bg-surface)]"
              >
                Home
              </Link>
              <Link
                href="/products"
                className="block rounded-lg px-3 py-2.5 hover:bg-[var(--bg-surface)]"
              >
                All Finds
              </Link>
              <Link
                href="/categories"
                className="block rounded-lg px-3 py-2.5 hover:bg-[var(--bg-surface)]"
              >
                Categories
              </Link>
              {topCategories.length > 0 && (
                <div className="ml-3 space-y-0.5 border-l border-[var(--border-hairline)] pl-3 text-sm font-normal">
                  {topCategories.map((cat) => (
                    <Link
                      key={cat._id}
                      href={`/categories/${cat.slug}`}
                      className="block rounded-md px-2 py-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-surface)] hover:text-[var(--text-primary)]"
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              )}
              <Link
                href="/collections"
                className="block rounded-lg px-3 py-2.5 hover:bg-[var(--bg-surface)]"
              >
                Collections
              </Link>
              <Link
                href="/blog"
                className="block rounded-lg px-3 py-2.5 hover:bg-[var(--bg-surface)]"
              >
                Buying Guides
              </Link>
              <Link
                href="/search"
                className="block rounded-lg px-3 py-2.5 hover:bg-[var(--bg-surface)]"
              >
                Search
              </Link>
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
