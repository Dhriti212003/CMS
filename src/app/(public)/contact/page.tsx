import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { LegalContentPage } from "@/components/public/legal-content-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Contact",
    description: `Get in touch with the ${settings.siteName} editorial team.`,
    pathname: "/contact",
    siteName: settings.siteName,
  });
}

export default async function ContactPage() {
  const { settings } = await getPublicSiteSettings();
  const email = settings.contactEmail;

  return (
    <LegalContentPage
      title="Contact"
      description="Questions about a guide, an outdated detail, or a category suggestion? Email the editorial team."
      html={settings.legalContent.contact}
      crumbLabel="Contact"
      reviewedAt={settings.legalReviewedAt}
      aside={
        email ? (
          <aside className="mt-10 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-elevated)] p-5">
            <p className="text-sm font-medium text-[var(--text-primary)]">Email us</p>
            <a
              href={`mailto:${email}`}
              className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-[var(--accent-primary)] hover:underline"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              {email}
            </a>
          </aside>
        ) : undefined
      }
    />
  );
}
