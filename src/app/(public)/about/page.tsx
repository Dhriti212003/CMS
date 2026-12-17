import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { LegalContentPage } from "@/components/public/legal-content-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "About Us",
    description: `Learn how ${settings.siteName} curates useful, aesthetic, and affordable everyday finds.`,
    pathname: "/about",
    siteName: settings.siteName,
  });
}

export default async function AboutPage() {
  const { settings } = await getPublicSiteSettings();
  return (
    <LegalContentPage
      title="About Us"
      description={settings.siteDescription}
      html={settings.legalContent.about}
      crumbLabel="About Us"
      reviewedAt={settings.legalReviewedAt}
    />
  );
}
