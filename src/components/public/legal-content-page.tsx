import { sanitizeArticleHtml } from "@/lib/sanitize";
import { Breadcrumbs } from "./breadcrumbs";

export function LegalContentPage({
  title,
  description,
  html,
  crumbLabel,
  aside,
}: {
  title: string;
  description?: string;
  html: string;
  crumbLabel: string;
  aside?: React.ReactNode;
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
      {aside}
    </div>
  );
}
