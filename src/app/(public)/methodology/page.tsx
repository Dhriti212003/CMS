import type { Metadata } from "next";
import { getPublicSiteSettings } from "@/modules/settings/service";
import { buildPageMetadata } from "@/lib/seo";
import { LegalContentPage } from "@/components/public/legal-content-page";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const { settings } = await getPublicSiteSettings();
  return buildPageMetadata({
    title: "Editorial Methodology",
    description: `How ${settings.siteName} researches, reviews, and updates its recommendations.`,
    pathname: "/methodology",
    siteName: settings.siteName,
  });
}

export default async function MethodologyPage() {
  const { settings } = await getPublicSiteSettings();
  return (
    <LegalContentPage
      title="Editorial Methodology"
      description="How we research products, handle images, and avoid fabricated claims."
      html={settings.legalContent.methodology}
      crumbLabel="Methodology"
      reviewedAt={settings.legalReviewedAt}
    />
  );
}
