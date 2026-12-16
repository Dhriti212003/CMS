import { connectDB } from "@/lib/db";
import { ProductModel } from "@/modules/products/model";
import { CategoryModel } from "@/modules/categories/model";
import { CollectionModel } from "@/modules/collections/model";
import { ArticleModel } from "@/modules/articles/model";
import { getStorageSummary } from "@/modules/media/service";
import { queryActivityLogs } from "@/modules/activity/service";
import { UserModel } from "@/modules/users/model";

export async function getAdminDashboardOverview() {
  await connectDB();

  const [
    totalProducts,
    publishedProducts,
    draftProducts,
    archivedProducts,
    productsWithAffiliate,
    totalCategories,
    activeCategories,
    totalCollections,
    publishedCollections,
    totalArticles,
    publishedArticles,
    storageSummary,
    recentProductsRaw,
    recentArticlesRaw,
    recentActivity,
    adminUsers,
  ] = await Promise.all([
    ProductModel.countDocuments({}),
    ProductModel.countDocuments({ status: "PUBLISHED" }),
    ProductModel.countDocuments({ status: "DRAFT" }),
    ProductModel.countDocuments({ status: "ARCHIVED" }),
    ProductModel.countDocuments({ "affiliate.url": { $ne: "" } }),
    CategoryModel.countDocuments({}),
    CategoryModel.countDocuments({ isActive: true }),
    CollectionModel.countDocuments({}),
    CollectionModel.countDocuments({ status: "PUBLISHED" }),
    ArticleModel.countDocuments({}),
    ArticleModel.countDocuments({ status: "PUBLISHED" }),
    getStorageSummary(),
    ProductModel.find({})
      .sort({ updatedAt: -1 })
      .limit(5)
      .select("name slug status updatedAt affiliate.url")
      .lean(),
    ArticleModel.find({ status: "PUBLISHED" })
      .sort({ publishedAt: -1 })
      .limit(5)
      .select("title slug publishedAt updatedAt")
      .lean(),
    queryActivityLogs({ page: 1, pageSize: 8 }),
    UserModel.find({ role: "SUPER_ADMIN" })
      .select("name email lastLoginAt")
      .sort({ createdAt: 1 })
      .lean(),
  ]);

  return {
    stats: {
      totalProducts,
      publishedProducts,
      draftProducts,
      archivedProducts,
      productsWithAffiliate,
      productsWithoutAffiliate: totalProducts - productsWithAffiliate,
      totalCategories,
      activeCategories,
      totalCollections,
      publishedCollections,
      totalArticles,
      publishedArticles,
      totalMediaFiles: storageSummary.totalMediaCount,
      estimatedImageBytes: storageSummary.totalProcessedBytes,
      storageWarningLevel: storageSummary.warningLevel,
    },
    recentProducts: recentProductsRaw.map((p) => ({
      _id: p._id.toString(),
      name: p.name,
      slug: p.slug,
      status: p.status,
      hasAffiliateUrl: Boolean(p.affiliate?.url),
      updatedAt: new Date(p.updatedAt).toISOString(),
    })),
    recentArticles: recentArticlesRaw.map((a) => ({
      _id: a._id.toString(),
      title: a.title,
      slug: a.slug,
      publishedAt: a.publishedAt ? new Date(a.publishedAt).toISOString() : null,
    })),
    recentActivity: recentActivity.items,
    admins: adminUsers.map((u) => ({
      _id: u._id.toString(),
      name: u.name,
      email: u.email,
      lastLoginAt: u.lastLoginAt ? new Date(u.lastLoginAt).toISOString() : null,
    })),
  };
}
