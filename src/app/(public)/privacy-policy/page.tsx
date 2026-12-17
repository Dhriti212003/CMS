import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { LegalContentPage } from "@/components/public/legal-content-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Privacy Policy",
    description: `How ${settings.siteName} handles visitor information and analytics.`,
    pathname: "/privacy-policy",
    siteName: settings.siteName,
  });
}

export default async function PrivacyPolicyPage() {
  const { settings } = await getPublicSiteSettings();
  return (
    <LegalContentPage
      title="Privacy Policy"
      html={settings.legalContent.privacyPolicy}
      crumbLabel="Privacy Policy"
      reviewedAt={settings.legalReviewedAt}
    />
  );
}
