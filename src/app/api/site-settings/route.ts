import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getPublicSiteSettings } from "@/modules/settings/service";

export async function GET() {
  try {
    const { settings, navCategories } = await getPublicSiteSettings();
    return ok({
      siteName: settings.siteName,
      siteTagline: settings.siteTagline,
      siteDescription: settings.siteDescription,
      logoUrl: settings.logoUrl,
      faviconUrl: settings.faviconUrl,
      contactEmail: settings.contactEmail,
      copyrightText: settings.copyrightText,
      socialLinks: settings.socialLinks,
      navCategories,
      footerLinks: settings.navigationSettings.footerLinks,
      affiliateSettings: {
        affiliateEnabled: settings.affiliateSettings.affiliateEnabled,
        disclosureShort: settings.affiliateSettings.disclosureShort,
        ctaLabel: settings.affiliateSettings.ctaLabel,
      },
      analyticsSettings: {
        analyticsEnabled: settings.analyticsSettings.analyticsEnabled,
        gaMeasurementId: settings.analyticsSettings.gaMeasurementId,
      },
      featureFlags: settings.featureFlags,
    });
  } catch (error) {
    return handleApiError(error);
  }
}
