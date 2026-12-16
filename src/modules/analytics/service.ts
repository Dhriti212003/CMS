import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { isValidObjectId } from "@/lib/utils";
import { getGaMeasurementId } from "@/config/env";
import { getOrCreateSiteSettings } from "@/modules/settings/service";
import { ProductModel } from "@/modules/products/model";
import { CollectionModel } from "@/modules/collections/model";
import { ArticleModel } from "@/modules/articles/model";
import {
  AnalyticsDailyModel,
  type AnalyticsResourceType,
} from "./model";

function getTodayDateString(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * Records bounded daily aggregate counts without storing PII or raw visitor logs.
 */
export async function recordBoundedAnalyticsEvent(params: {
  resourceType: AnalyticsResourceType;
  resourceId: string;
  eventType: "view" | "affiliate_click";
}): Promise<void> {
  if (!isValidObjectId(params.resourceId)) return;
  try {
    await connectDB();
    const settings = await getOrCreateSiteSettings();
    if (!settings.analyticsSettings.firstPartyCountersEnabled) return;

    const date = getTodayDateString();
    const incField =
      params.eventType === "affiliate_click"
        ? { affiliateClicks: 1 }
        : { views: 1 };

    await AnalyticsDailyModel.updateOne(
      {
        date,
        resourceType: params.resourceType,
        resourceId: new mongoose.Types.ObjectId(params.resourceId),
      },
      { $inc: incField },
      { upsert: true }
    );
  } catch (err) {
    // Analytics must never interrupt visitor browsing or affiliate navigation
    console.error("[Analytics] Failed to increment daily counter:", err);
  }
}

export async function getAdminAnalyticsSummary() {
  await connectDB();
  const [settings, recentCounters, publishedProducts, publishedCollections, publishedArticles] =
    await Promise.all([
      getOrCreateSiteSettings(),
      AnalyticsDailyModel.find({})
        .sort({ date: -1, affiliateClicks: -1, views: -1 })
        .limit(30)
        .lean(),
      ProductModel.countDocuments({ status: "PUBLISHED" }),
      CollectionModel.countDocuments({ status: "PUBLISHED" }),
      ArticleModel.countDocuments({ status: "PUBLISHED" }),
    ]);

  const totals = recentCounters.reduce(
    (acc, row) => {
      acc.views += row.views || 0;
      acc.affiliateClicks += row.affiliateClicks || 0;
      return acc;
    },
    { views: 0, affiliateClicks: 0 }
  );

  const productIds = recentCounters
    .filter((r) => r.resourceType === "PRODUCT")
    .map((r) => r.resourceId);
  const products = await ProductModel.find({ _id: { $in: productIds } })
    .select("name slug")
    .lean();
  const productMap = new Map(products.map((p) => [p._id.toString(), p]));

  const envMeasurementId = getGaMeasurementId();
  const configuredGaId =
    settings.analyticsSettings.gaMeasurementId || envMeasurementId || "";

  return {
    configuration: {
      analyticsEnabled: settings.analyticsSettings.analyticsEnabled,
      gaMeasurementId: configuredGaId,
      gaConfigured: Boolean(
        settings.analyticsSettings.analyticsEnabled && configuredGaId
      ),
      firstPartyCountersEnabled:
        settings.analyticsSettings.firstPartyCountersEnabled,
    },
    databaseCounts: {
      publishedProducts,
      publishedCollections,
      publishedArticles,
    },
    firstPartyTotals: totals,
    recentDailyRecords: recentCounters.map((r) => {
      const prod =
        r.resourceType === "PRODUCT"
          ? productMap.get(r.resourceId.toString())
          : undefined;
      return {
        date: r.date,
        resourceType: r.resourceType,
        resourceId: r.resourceId.toString(),
        label: prod?.name ?? r.resourceId.toString(),
        views: r.views,
        affiliateClicks: r.affiliateClicks,
      };
    }),
  };
}
