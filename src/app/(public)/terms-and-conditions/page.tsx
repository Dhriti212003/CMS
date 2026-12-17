import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { LegalContentPage } from "@/components/public/legal-content-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Terms and Conditions",
    description: `Terms governing use of ${settings.siteName}.`,
    pathname: "/terms-and-conditions",
    siteName: settings.siteName,
  });
}

export default async function TermsPage() {
  const { settings } = await getPublicSiteSettings();
  return (
    <LegalContentPage
      title="Terms and Conditions"
      html={settings.legalContent.termsAndConditions}
      crumbLabel="Terms and Conditions"
      reviewedAt={settings.legalReviewedAt}
    />
  );
}
