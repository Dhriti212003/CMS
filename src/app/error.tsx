"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Unhandled route error:", error);
  }, [error]);

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-2xl flex-col items-center justify-center px-4 py-16 text-center">
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-8 shadow-sm">
        <h1 className="text-2xl font-semibold text-[var(--text-primary)]">
          Something went wrong while loading this page
        </h1>
        <p className="mt-3 text-sm text-[var(--text-muted)]">
          An unexpected error occurred. Try reloading the section or returning to
          the homepage.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--accent-primary-hover)]"
          >
            Try again
          </button>
          <Link
            href="/"
            className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition hover:bg-[var(--bg-surface)]"
          >
            Return home
          </Link>
        </div>
      </div>
    </div>
  );
}
