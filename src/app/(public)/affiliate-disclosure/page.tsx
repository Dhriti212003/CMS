import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { LegalContentPage } from "@/components/public/legal-content-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Affiliate Disclosure",
    description: `How affiliate links work on ${settings.siteName}.`,
    pathname: "/affiliate-disclosure",
    siteName: settings.siteName,
  });
}

export default async function AffiliateDisclosurePage() {
  const { settings } = await getPublicSiteSettings();
  return (
    <LegalContentPage
      title="Affiliate Disclosure"
      description="Transparency about how this website may earn from qualifying purchases."
      html={settings.legalContent.affiliateDisclosure}
      crumbLabel="Affiliate Disclosure"
      reviewedAt={settings.legalReviewedAt}
    />
  );
}
