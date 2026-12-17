import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Circle,
  ImageIcon,
  Link2,
  ListChecks,
  ShieldCheck,
  Target,
} from "lucide-react";
import { getAmazonReadinessSnapshot } from "@/modules/readiness/service";
import { formatDate } from "@/lib/utils";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export const dynamic = "force-dynamic";

function percent(current: number, target: number): number {
  if (target <= 0) return 0;
  return Math.min(100, Math.round((current / target) * 100));
}

export default async function AdminReadinessPage() {
  const snapshot = await getAmazonReadinessSnapshot();
  const prepared = snapshot.overallStatus === "PREPARED_FOR_MANUAL_APPLICATION";

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Amazon Associates Readiness
          </h1>
          <p className="mt-1 max-w-3xl text-sm text-[var(--text-muted)]">
            Internal, database-backed preparation checklist for the site&apos;s
            original content and compliance foundations. Sample or draft entries
            are excluded from genuine counts.
          </p>
        </div>
        <div className="flex flex-col items-start gap-2 sm:items-end">
          <span
            className={
              prepared
                ? "inline-flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-1.5 text-xs font-semibold text-green-800"
                : "inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900"
            }
          >
            {prepared ? (
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-4 w-4" aria-hidden="true" />
            )}
            {prepared
              ? "Prepared for manual application review"
              : "Not ready — gaps remain"}
          </span>
          <span className="text-xs text-[var(--text-muted)]">
            Data checked {formatDate(snapshot.generatedAt)}
          </span>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl border border-[#e7d4ac] bg-[#fbf4e4] p-4 text-sm text-[#6b4b13]">
        <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <p>{snapshot.disclaimer}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Preparation checklist</CardDescription>
            <CardTitle className="mt-1 font-serif text-3xl">
              {snapshot.checklist.passed}/{snapshot.checklist.total}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-[var(--text-muted)]">
              Checks passing based on current database state. Not an approval
              probability.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Genuine published products</CardDescription>
            <CardTitle className="mt-1 font-serif text-3xl">
              {snapshot.contentCounts.genuinePublishedProducts}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-[var(--text-muted)]">
              Target 30 · {snapshot.contentCounts.genuineDraftProducts} genuine
              draft(s) · {snapshot.contentCounts.samplePublishedItems} published
              sample item(s) excluded
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Editorial & collections</CardDescription>
            <CardTitle className="mt-1 font-serif text-3xl">
              {snapshot.contentCounts.publishedGuides} /{" "}
              {snapshot.contentCounts.publishedCollections}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-[var(--text-muted)]">
              Published guides (target 15) / published collections (target 9)
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-1">
            <CardDescription>Media rights</CardDescription>
            <CardTitle className="mt-1 font-serif text-3xl">
              {snapshot.mediaSummary.verified}/{snapshot.mediaSummary.total}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xs text-[var(--text-muted)]">
              Verified commercial-use · {snapshot.mediaSummary.pending} pending
              · {" "}
              {snapshot.mediaSummary.publiclyReferencedUnverified} public ref(s)
              unverified · {" "}
              {snapshot.mediaSummary.amazonProvidedStored} Amazon-provided stored
            </p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <Target className="h-5 w-5 text-[var(--accent-primary)]" aria-hidden="true" />
          <div>
            <CardTitle>Genuine content targets</CardTitle>
            <CardDescription>
              Counts come from real database records. Drafts and sample-* content
              are excluded.
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          {snapshot.targets.map((target) => {
            const pct = percent(target.current, target.target);
            const met = target.current >= target.target;
            return (
              <div key={target.id}>
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <p className="text-sm font-medium">{target.label}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {target.note}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className={
                        met
                          ? "text-sm font-semibold text-green-700"
                          : "text-sm font-semibold text-[var(--text-primary)]"
                      }
                    >
                      {target.current} / {target.target}
                    </span>
                    <Link
                      href={target.actionHref}
                      className="text-xs font-medium text-[var(--accent-primary)] hover:underline"
                    >
                      Open
                    </Link>
                  </div>
                </div>
                <div
                  className="mt-2 h-2 overflow-hidden rounded-full bg-[var(--bg-surface)]"
                  role="progressbar"
                  aria-label={target.label}
                  aria-valuemin={0}
                  aria-valuemax={target.target}
                  aria-valuenow={Math.min(target.current, target.target)}
                >
                  <div
                    className={
                      met
                        ? "h-full rounded-full bg-green-600"
                        : "h-full rounded-full bg-[var(--accent-primary)]"
                    }
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-2">
            <ListChecks
              className="h-5 w-5 text-[var(--accent-primary)]"
              aria-hidden="true"
            />
            <div>
              <CardTitle>Readiness checks</CardTitle>
              <CardDescription>
                Every check is derived from current settings, content, media, and
                link records.
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-[var(--border-hairline)]">
              {snapshot.checks.map((check) => (
                <li key={check.id} className="flex gap-3 py-3 text-sm">
                  {check.passed ? (
                    <CheckCircle2
                      className="mt-0.5 h-5 w-5 shrink-0 text-green-600"
                      aria-label="Passed"
                    />
                  ) : (
                    <Circle
                      className="mt-0.5 h-5 w-5 shrink-0 text-amber-600"
                      aria-label="Needs attention"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">{check.label}</p>
                    <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                      {check.detail}
                    </p>
                  </div>
                  {check.actionHref && (
                    <Link
                      href={check.actionHref}
                      className="inline-flex shrink-0 items-center gap-1 self-start rounded-lg border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-surface)]"
                    >
                      {check.actionLabel ?? "Open"}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <Link2
                className="h-5 w-5 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <CardTitle>Affiliate configuration</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  Amazon programme status
                </p>
                <p className="font-medium">
                  {snapshot.affiliateSummary.programStatus.replace(/_/g, " ")}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  Global affiliate switch
                </p>
                <p className="font-medium">
                  {snapshot.affiliateSummary.affiliateEnabled
                    ? "Enabled"
                    : "Disabled"}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  Products with affiliate URL / active links
                </p>
                <p className="font-medium">
                  {snapshot.affiliateSummary.productsWithAffiliateUrl} /{" "}
                  {snapshot.affiliateSummary.activeProductAffiliateLinks}
                </p>
              </div>
              <div>
                <p className="text-xs text-[var(--text-muted)]">
                  Current short disclosure
                </p>
                <p className="mt-1 rounded-lg bg-[var(--bg-canvas)] p-2.5 text-xs leading-relaxed">
                  {snapshot.affiliateSummary.disclosureShort || "Missing"}
                </p>
              </div>
              <Link
                href="/admin/affiliate"
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
              >
                Review affiliate settings
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
              </Link>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center gap-2">
              <ImageIcon
                className="h-5 w-5 text-[var(--accent-primary)]"
                aria-hidden="true"
              />
              <CardTitle>Media rights summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <p className="flex justify-between gap-3">
                <span className="text-[var(--text-muted)]">Total media</span>
                <span className="font-medium">{snapshot.mediaSummary.total}</span>
              </p>
              <p className="flex justify-between gap-3">
                <span className="text-[var(--text-muted)]">Verified</span>
                <span className="font-medium text-green-700">
                  {snapshot.mediaSummary.verified}
                </span>
              </p>
              <p className="flex justify-between gap-3">
                <span className="text-[var(--text-muted)]">Pending</span>
                <span className="font-medium">{snapshot.mediaSummary.pending}</span>
              </p>
              <p className="flex justify-between gap-3">
                <span className="text-[var(--text-muted)]">Rejected</span>
                <span className="font-medium text-red-700">
                  {snapshot.mediaSummary.rejected}
                </span>
              </p>
              <div className="flex flex-wrap gap-3 pt-2 text-xs font-medium">
                <Link
                  href="/admin/media"
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  Media Library
                </Link>
                <Link
                  href="/admin/media/register"
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  Rights register
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center gap-2">
          <AlertTriangle
            className="h-5 w-5 text-amber-600"
            aria-hidden="true"
          />
          <div>
            <CardTitle>Remaining gaps and blockers</CardTitle>
            <CardDescription>
              {snapshot.blockers.length === 0
                ? "No preparation gaps detected in the current database."
                : `${snapshot.blockers.length} actionable item(s) need attention before applying.`}
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent>
          {snapshot.blockers.length === 0 ? (
            <div className="flex items-start gap-3 rounded-lg border border-green-200 bg-green-50 p-4 text-sm text-green-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                All tracked preparation checks currently pass. This still does
                not guarantee or predict Amazon approval; Amazon decides
                eligibility and programme acceptance.
              </p>
            </div>
          ) : (
            <ul className="space-y-2.5">
              {snapshot.blockers.map((blocker, index) => (
                <li
                  key={`${blocker.category}-${index}`}
                  className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--text-muted)]">
                      {blocker.category}
                    </p>
                    <p className="mt-0.5">{blocker.message}</p>
                  </div>
                  {blocker.actionHref && (
                    <Link
                      href={blocker.actionHref}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-surface)]"
                    >
                      {blocker.actionLabel ?? "Open"}
                      <ArrowRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <p className="text-xs text-[var(--text-muted)]">
        Related preparation tools:{" "}
        <Link href="/admin/media/register" className="underline">
          Media rights register
        </Link>{" "}
        ·{" "}
        <Link href="/admin/settings" className="underline">
          Trust, legal &amp; methodology content
        </Link>{" "}
        ·{" "}
        <Link href="/methodology" className="underline" target="_blank">
          Public editorial methodology
        </Link>
        .
      </p>
    </div>
  );
}
