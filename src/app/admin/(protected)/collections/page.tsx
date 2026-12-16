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
import type { SerializedCollection } from "@/modules/collections/service";

export default function AdminCollectionsPage() {
  const [collections, setCollections] = useState<SerializedCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<SerializedCollection | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/collections?pageSize=50");
      const json = await res.json();
      if (json.success) setCollections(json.data);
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
    const res = await fetch(`/api/admin/collections/${id}/${action}`, {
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
      const res = await fetch(`/api/admin/collections/${deleteTarget._id}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        toast.error(json?.error?.message || "Failed to delete collection.");
        return;
      }
      toast.success("Collection deleted.");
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
          <h1 className="font-serif text-3xl font-semibold">Collections</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Group published products into themed sets like Dream Desk Setup or Hostel Essentials.
          </p>
        </div>
        <Link
          href="/admin/collections/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-4 w-4" /> Create collection
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All collections ({collections.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="h-32 animate-pulse rounded-lg bg-[var(--bg-surface)]" />
          ) : collections.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              No collections created yet.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                    <th className="py-2.5 pr-4">Collection</th>
                    <th className="py-2.5 pr-4">Products</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Updated</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {collections.map((col) => (
                    <tr key={col._id}>
                      <td className="py-3 pr-4">
                        <Link
                          href={`/admin/collections/${col._id}/edit`}
                          className="font-medium hover:text-[var(--accent-primary)]"
                        >
                          {col.title}
                        </Link>
                        <p className="text-xs text-[var(--text-muted)]">
                          /{col.slug}
                        </p>
                      </td>
                      <td className="py-3 pr-4 text-xs">{col.productCount}</td>
                      <td className="py-3 pr-4">
                        <StatusBadge status={col.status} />
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-muted)]">
                        {formatDate(col.updatedAt)}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          {col.status === "PUBLISHED" && (
                            <Link
                              href={`/collections/${col.slug}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </Link>
                          )}
                          <Link
                            href={`/admin/collections/${col._id}/edit`}
                            className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </Link>
                          {col.status !== "PUBLISHED" && (
                            <button
                              type="button"
                              title="Publish"
                              onClick={() => handleTransition(col._id, "publish")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 text-[var(--accent-primary)] hover:bg-[var(--bg-surface)]"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {col.status === "PUBLISHED" && (
                            <button
                              type="button"
                              title="Unpublish (move to draft)"
                              onClick={() => handleTransition(col._id, "unpublish")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <EyeOff className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {col.status !== "ARCHIVED" && (
                            <button
                              type="button"
                              title="Archive"
                              onClick={() => handleTransition(col._id, "archive")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <Archive className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {col.status === "ARCHIVED" && (
                            <button
                              type="button"
                              title="Restore as draft"
                              onClick={() => handleTransition(col._id, "restore")}
                              className="rounded-md border border-[var(--border-hairline)] p-1.5 hover:bg-[var(--bg-surface)]"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            title="Delete"
                            onClick={() => setDeleteTarget(col)}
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
        title="Delete collection?"
        description={`"${deleteTarget?.title}" will be permanently removed. Products inside this collection will remain intact.`}
        confirmLabel="Delete collection"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
