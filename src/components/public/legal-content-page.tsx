import { sanitizeArticleHtml } from "@/lib/sanitize";
import { formatDate } from "@/lib/utils";
import { Breadcrumbs } from "./breadcrumbs";

export function LegalContentPage({
  title,
  description,
  html,
  crumbLabel,
  aside,
  reviewedAt,
}: {
  title: string;
  description?: string;
  html: string;
  crumbLabel: string;
  aside?: React.ReactNode;
  reviewedAt?: string | null;
}) {
  const safeHtml = sanitizeArticleHtml(html || "");

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
      <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: crumbLabel }]} />
      <header className="mb-8 max-w-2xl">
        <h1 className="font-serif text-3xl font-semibold sm:text-4xl">{title}</h1>
        {description && (
          <p className="mt-2 text-sm text-[var(--text-muted)] sm:text-base">{description}</p>
        )}
      </header>
      <article
        className="editorial-prose"
        dangerouslySetInnerHTML={{ __html: safeHtml }}
      />
      {reviewedAt && (
        <p className="mt-8 border-t border-[var(--border-hairline)] pt-3 text-xs text-[var(--text-muted)]">
          Last reviewed by our editorial team: {formatDate(reviewedAt)}
        </p>
      )}
      {aside}
    </div>
  );
}
