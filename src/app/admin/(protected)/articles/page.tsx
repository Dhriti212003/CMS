"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  Plus,
  Edit3,
  Trash2,
  CheckCircle2,
  Archive,
  Eye,
  EyeOff,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatusBadge } from "@/components/shared/status-badge";
import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { formatDate } from "@/lib/utils";
import type { SerializedArticle } from "@/modules/articles/service";

export default function AdminArticlesPage() {
  const [articles, setArticles] = useState<SerializedArticle[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<SerializedArticle | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/articles?pageSize=50");
      const json = await res.json();
      if (json.success) setArticles(json.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleTransition(
    id: string,
    action: "publish" | "unpublish" | "archive" | "restore"
  ) {
    const res = await fetch(`/api/admin/articles/${id}/${action}`, {
      method: "POST",
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast.error(json?.error?.message || "Action failed.");
      return;
    }
    toast.success(json.message);
    await loadData();
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/articles/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to delete article.");
        return;
      }
      toast.success("Article deleted.");
      setDeleteTarget(null);
      await loadData();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Blogs & Buying Guides
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Write structured, helpful buying guides with comparisons, tables, and linked products.
          </p>
        </div>
        <Link
          href="/admin/articles/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-4 w-4" /> Write buying guide
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All articles ({articles.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-32 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
          ) : articles.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              No articles written yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                    <th className="py-2.5 pr-4">Title</th>
                    <th className="py-2.5 pr-4">Author</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Updated</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {articles.map((art) => (
                    <tr key={art._id}>
                      <td className="py-3 pr-4">
                        <Link
                          href={`/admin/articles/${art._id}/edit`}
                          className="font-medium hover:text-[var(--accent-primary)]"
                        >
                          {art.title}
                        </Link>
                        <p className="text-xs text-[var(--text-muted)]">
                          /{art.slug}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{art.authorName}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={art.status} />
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-muted)]">
                        {formatDate(art.updatedAt)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {art.status === "PUBLISHED" && (
                            <Link
                              href={`/blog/${art.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          <Link
                            href={`/admin/articles/${art._id}/edit`}
                            className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          {art.status !== "PUBLISHED" && (
                            <button
                              type="button"
                              title="Publish"
                              onClick={() => handleTransition(art._id, "publish")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 text-[var(--accent-primary)] hover:bg-[var(--bg-surface)]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {art.status === "PUBLISHED" && (
                            <button
                              type="button"
                              title="Unpublish (move to draft)"
                              onClick={() => handleTransition(art._id, "unpublish")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {art.status !== "ARCHIVED" && (
                            <button
                              type="button"
                              title="Archive"
                              onClick={() => handleTransition(art._id, "archive")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {art.status === "ARCHIVED" && (
                            <button
                              type="button"
                              title="Restore as draft"
                              onClick={() => handleTransition(art._id, "restore")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => setDeleteTarget(art)}
                            className="rounded-md border border-[var(--border-hairline)] p-1.5 text-[#b43c32] hover:bg-[var(--bg-surface)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete article?"
        description={`"${deleteTarget?.title}" will be permanently removed.`}
        confirmLabel="Delete article"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
