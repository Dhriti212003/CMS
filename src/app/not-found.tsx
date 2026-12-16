import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 shadow-sm">
        <p className="text-sm font-medium text-[var(--accent-secondary)]">404</p>
        <h1 className="mt-2 text-3xl font-semibold text-[var(--text-primary)]">
          Page not found
        </h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          The product, guide, or page you requested is unavailable or has moved.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/"
            className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-primary-hover)]"
          >
            Browse homepage
          </Link>
          <Link
            href="/products"
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-surface)]"
          >
            Explore all finds
          </Link>
        </div>
      </div>
    </div>
  );
}
