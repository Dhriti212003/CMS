import Link from "next/link";
import {
  Plus,
  Package,
  FolderTree,
  Layers,
  FileText,
  ImageIcon,
  Home,
  ExternalLink,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";
import { getAdminDashboardOverview } from "@/modules/dashboard/service";
import { getAmazonReadinessSnapshot } from "@/modules/readiness/service";
import { formatBytes, formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const [data, readiness] = await Promise.all([
    getAdminDashboardOverview(),
    getAmazonReadinessSnapshot(),
  ]);
  const { stats } = data;

  const metricCards = [
    {
      label: "Products",
      value: stats.totalProducts,
      sub: `${stats.publishedProducts} published · ${stats.draftProducts} draft · ${stats.archivedProducts} archived`,
      href: "/admin/products",
    },
    {
      label: "Categories",
      value: stats.totalCategories,
      sub: `${stats.activeCategories} active on public site`,
      href: "/admin/categories",
    },
    {
      label: "Collections",
      value: stats.totalCollections,
      sub: `${stats.publishedCollections} published collections`,
      href: "/admin/collections",
    },
    {
      label: "Buying Guides",
      value: stats.totalArticles,
      sub: `${stats.publishedArticles} published articles`,
      href: "/admin/articles",
    },
    {
      label: "Affiliate Coverage",
      value: stats.productsWithAffiliate,
      sub: `${stats.productsWithoutAffiliate} products without affiliate URL`,
      href: "/admin/affiliate",
    },
    {
      label: "Media Storage (Est.)",
      value: formatBytes(stats.estimatedImageBytes),
      sub: `${stats.totalMediaFiles} WebP files in MongoDB`,
      href: "/admin/media",
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Dashboard Overview</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Shared workspace status across products, editorial guides, media, and recent administrator activity.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
          >
            <Plus className="h-4 w-4" /> Add product
          </Link>
          <Link
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-4 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <ExternalLink className="h-4 w-4" /> View public site
          </Link>
        </div>
      </div>

      {stats.storageWarningLevel !== "normal" && (
        <div className="flex items-start gap-3 rounded-xl border border-[#ead0ad] bg-[#f9efe1] p-4 text-sm text-[#7c4b15]">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">
              Image storage is approaching MongoDB free-tier thresholds
            </p>
            <p className="mt-0.5">
              Processed images currently use {formatBytes(stats.estimatedImageBytes)}. Review unused images in{" "}
              <Link href="/admin/media" className="underline">
                Media Library
              </Link>
              .
            </p>
          </div>
        </div>
      )}

      <Link href="/admin/readiness" className="group block">
        <Card className="transition-colors group-hover:border-[var(--accent-primary)]">
          <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
            <div className="flex items-start gap-3">
              <ShieldCheck
                className="mt-0.5 h-5 w-5 shrink-0 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <div>
                <p className="font-medium">Amazon Associates readiness</p>
                <p className="text-xs text-[var(--text-muted)]">
                  {readiness.checklist.passed}/{readiness.checklist.total} preparation
                  checks passing · {readiness.blockers.length} remaining gap(s) ·{" "}
                  {readiness.contentCounts.genuinePublishedProducts} genuine published
                  product(s)
                </p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Internal checklist only; not an approval prediction.
                </p>
              </div>
            </div>
            <span
              className={
                readiness.overallStatus === "PREPARED_FOR_MANUAL_APPLICATION"
                  ? "rounded-full bg-green-100 px-3 py-1 text-xs font-semibold text-green-800"
                  : "rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900"
              }
            >
              {readiness.overallStatus === "PREPARED_FOR_MANUAL_APPLICATION"
                ? "Prepared for manual review"
                : "Not ready — gaps remain"}
            </span>
          </CardContent>
        </Card>
      </Link>

      {/* Database Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {metricCards.map((card) => (
          <Link key={card.label} href={card.href} className="group block">
            <Card className="h-full transition-colors group-hover:border-[var(--accent-primary)]">
              <CardHeader className="pb-1">
                <p className="text-xs font-medium text-[var(--text-muted)]">
                  {card.label}
                </p>
                <CardTitle className="mt-1 font-serif text-3xl">
                  {card.value}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-[var(--text-muted)]">{card.sub}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2.5">
          <Link
            href="/admin/products/new"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <Package className="h-4 w-4 text-[var(--accent-primary)]" /> Add product
          </Link>
          <Link
            href="/admin/categories/new"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <FolderTree className="h-4 w-4 text-[var(--accent-primary)]" /> Create category
          </Link>
          <Link
            href="/admin/collections/new"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <Layers className="h-4 w-4 text-[var(--accent-primary)]" /> Create collection
          </Link>
          <Link
            href="/admin/articles/new"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <FileText className="h-4 w-4 text-[var(--accent-primary)]" /> Write buying guide
          </Link>
          <Link
            href="/admin/media"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <ImageIcon className="h-4 w-4 text-[var(--accent-primary)]" /> Upload image
          </Link>
          <Link
            href="/admin/homepage"
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] px-3.5 py-2 text-sm font-medium hover:bg-[var(--bg-surface)]"
          >
            <Home className="h-4 w-4 text-[var(--accent-primary)]" /> Manage homepage
          </Link>
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Products */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent products</CardTitle>
            <Link
              href="/admin/products"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Manage all
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentProducts.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                No products created yet. Start by adding your first everyday find.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {data.recentProducts.map((p) => (
                  <li
                    key={p._id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0">
                      <Link
                        href={`/admin/products/${p._id}/edit`}
                        className="block truncate font-medium hover:text-[var(--accent-primary)]"
                      >
                        {p.name}
                      </Link>
                      <p className="text-xs text-[var(--text-muted)]">
                        Updated {formatDate(p.updatedAt)} ·{" "}
                        {p.hasAffiliateUrl ? "Affiliate URL set" : "No affiliate link"}
                      </p>
                    </div>
                    <StatusBadge status={p.status} />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recently Published Articles */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recently published buying guides</CardTitle>
            <Link
              href="/admin/articles"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Manage all
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentArticles.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                No buying guides published yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {data.recentArticles.map((a) => (
                  <li
                    key={a._id}
                    className="flex items-center justify-between gap-3 py-3 text-sm"
                  >
                    <Link
                      href={`/admin/articles/${a._id}/edit`}
                      className="min-w-0 truncate font-medium hover:text-[var(--accent-primary)]"
                    >
                      {a.title}
                    </Link>
                    <span className="shrink-0 text-xs text-[var(--text-muted)]">
                      {formatDate(a.publishedAt)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Admin Activity & Super Admins */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent administrator activity</CardTitle>
            <Link
              href="/admin/activity"
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
            >
              Full history
            </Link>
          </CardHeader>
          <CardContent>
            {data.recentActivity.length === 0 ? (
              <p className="py-6 text-center text-sm text-[var(--text-muted)]">
                No activity logged yet.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {data.recentActivity.map((log) => (
                  <li key={log._id} className="py-2.5 text-sm">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-[var(--text-primary)]">
                        {log.description}
                      </span>
                      <span className="text-xs text-[var(--text-muted)]">
                        {formatDate(log.timestamp)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Super Admin team</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {data.admins.map((admin) => (
              <div
                key={admin._id}
                className="rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm"
              >
                <p className="font-medium">{admin.name}</p>
                <p className="text-xs text-[var(--text-muted)]">{admin.email}</p>
                <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                  Last login:{" "}
                  {admin.lastLoginAt ? formatDate(admin.lastLoginAt) : "Never"}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
