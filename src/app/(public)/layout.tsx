import { getPublicSiteSettings } from "@/modules/settings/service";
import { SiteHeader } from "@/components/public/site-header";
import { SiteFooter } from "@/components/public/site-footer";
import { GoogleAnalyticsScript } from "@/components/shared/ga-script";

export const dynamic = "force-dynamic";

export default async function PublicLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { settings, navCategories } = await getPublicSiteSettings();
  const gaId =
    settings.analyticsSettings.gaMeasurementId ||
    process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ||
    "";

  return (
    <div className="flex min-h-screen flex-col">
      <GoogleAnalyticsScript
        enabled={settings.analyticsSettings.analyticsEnabled}
        measurementId={gaId}
      />
      <SiteHeader
        siteName={settings.siteName}
        logoUrl={settings.logoUrl}
        navCategories={navCategories}
      />
      <main className="flex-1">{children}</main>
      <SiteFooter settings={settings} categories={navCategories} />
    </div>
  );
}
