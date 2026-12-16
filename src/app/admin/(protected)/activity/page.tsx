import Link from "next/link";
import { queryActivityLogs } from "@/modules/activity/service";
import { listSuperAdmins } from "@/modules/users/service";
import { ACTIVITY_RESOURCE_TYPES } from "@/modules/activity/model";
import { formatDate } from "@/lib/utils";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PaginationControls } from "@/components/shared/pagination-controls";

export const dynamic = "force-dynamic";

export default async function AdminActivityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const sp = await searchParams;
  const [logs, admins] = await Promise.all([
    queryActivityLogs({
      userId: sp.userId,
      resourceType: sp.resourceType,
      action: sp.action,
      from: sp.from,
      to: sp.to,
      page: sp.page,
      pageSize: 20,
    }),
    listSuperAdmins(),
  ]);

  function buildPageHref(nextPage: number) {
    const params = new URLSearchParams();
    if (sp.userId) params.set("userId", sp.userId);
    if (sp.resourceType) params.set("resourceType", sp.resourceType);
    if (sp.action) params.set("action", sp.action);
    if (sp.from) params.set("from", sp.from);
    if (sp.to) params.set("to", sp.to);
    params.set("page", String(nextPage));
    return `/admin/activity?${params.toString()}`;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Activity History</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Shared audit trail of logins, content publishing, media actions, settings updates, and password changes.
        </p>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-5">
          <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <select
              name="userId"
              defaultValue={sp.userId || ""}
              aria-label="Filter by administrator"
              className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
            >
              <option value="">All administrators</option>
              {admins.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>

            <select
              name="resourceType"
              defaultValue={sp.resourceType || ""}
              aria-label="Filter by resource type"
              className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
            >
              <option value="">All resource types</option>
              {ACTIVITY_RESOURCE_TYPES.map((rt) => (
                <option key={rt} value={rt}>
                  {rt}
                </option>
              ))}
            </select>

            <input
              type="date"
              name="from"
              defaultValue={sp.from || ""}
              aria-label="From date"
              className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
            />
            <input
              type="date"
              name="to"
              defaultValue={sp.to || ""}
              aria-label="To date"
              className="h-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-elevated)] px-3 text-sm"
            />

            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-[var(--accent-primary)] px-4 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
              >
                Filter
              </button>
              <Link
                href="/admin/activity"
                className="inline-flex items-center rounded-lg border border-[var(--border-hairline)] px-3 text-sm hover:bg-[var(--bg-surface)]"
              >
                Reset
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Audit log ({logs.pagination.totalRecords})</CardTitle>
        </CardHeader>
        <CardContent>
          {logs.items.length === 0 ? (
            <p className="py-8 text-center text-sm text-[var(--text-muted)]">
              No matching activity entries found.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                    <th className="py-2.5 pr-4">Timestamp</th>
                    <th className="py-2.5 pr-4">Admin</th>
                    <th className="py-2.5 pr-4">Resource</th>
                    <th className="py-2.5 pr-4">Action</th>
                    <th className="py-2.5">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {logs.items.map((item) => (
                    <tr key={item._id}>
                      <td className="whitespace-nowrap py-3 pr-4 text-xs text-[var(--text-muted)]">
                        {formatDate(item.timestamp)}
                      </td>
                      <td className="whitespace-nowrap py-3 pr-4 font-medium">
                        {item.actorName}
                      </td>
                      <td className="py-3 pr-4">
                        <Badge>{item.resourceType}</Badge>
                      </td>
                      <td className="py-3 pr-4 font-mono text-xs">
                        {item.action}
                      </td>
                      <td className="py-3">{item.description}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <PaginationControls
            pagination={logs.pagination}
            buildHref={buildPageHref}
          />
        </CardContent>
      </Card>
    </div>
  );
}
