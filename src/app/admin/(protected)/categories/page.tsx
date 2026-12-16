"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Plus, Edit3, Trash2, CheckCircle2, XCircle } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { SerializedCategory } from "@/modules/categories/service";

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<SerializedCategory[]>([]);
  const [loading, setLoading] = useState(true);

  const [deleteTarget, setDeleteTarget] = useState<SerializedCategory | null>(
    null
  );
  const [reassignId, setReassignId] = useState("");
  const [dependencyNote, setDependencyNote] = useState("");
  const [deleting, setDeleting] = useState(false);

  const loadCategories = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/categories?pageSize=50");
      const json = await res.json();
      if (json.success) setCategories(json.data);
    } catch {
      toast.error("Failed to load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCategories();
  }, [loadCategories]);

  async function handleToggleActive(cat: SerializedCategory) {
    const res = await fetch(`/api/admin/categories/${cat._id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        imageId: cat.imageId,
        parentCategoryId: cat.parentCategoryId,
        displayOrder: cat.displayOrder,
        isActive: !cat.isActive,
        showInNavigation: cat.showInNavigation,
        featured: cat.featured,
        seo: cat.seo,
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast.error(json?.error?.message || "Update failed.");
      return;
    }
    toast.success(`Category ${!cat.isActive ? "activated" : "disabled"}.`);
    await loadCategories();
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const qs = reassignId ? `?reassignTo=${encodeURIComponent(reassignId)}` : "";
      const res = await fetch(`/api/admin/categories/${deleteTarget._id}${qs}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setDependencyNote(json?.error?.message || "Cannot delete category.");
        toast.error(json?.error?.message || "Cannot delete category.");
        return;
      }
      toast.success("Category deleted.");
      setDeleteTarget(null);
      setReassignId("");
      setDependencyNote("");
      await loadCategories();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Categories</h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Create, organize, nest, activate, or safely remove product and guide categories.
          </p>
        </div>
        <Link
          href="/admin/categories/new"
          className="inline-flex items-center gap-2 rounded-lg bg-[var(--accent-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--accent-primary-hover)]"
        >
          <Plus className="h-4 w-4" /> Create category
        </Link>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All categories ({categories.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="space-y-3">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="h-12 animate-pulse rounded-lg bg-[var(--bg-surface)]"
                />
              ))}
            </div>
          ) : categories.length === 0 ? (
            <p className="py-10 text-center text-sm text-[var(--text-muted)]">
              No categories created yet. Create your first category to start organizing products.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
                    <th className="py-2.5 pr-4">Name</th>
                    <th className="py-2.5 pr-4">Parent</th>
                    <th className="py-2.5 pr-4">Order</th>
                    <th className="py-2.5 pr-4">Status</th>
                    <th className="py-2.5 pr-4">Nav</th>
                    <th className="py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-hairline)]">
                  {categories.map((cat) => (
                    <tr key={cat._id}>
                      <td className="py-3 pr-4">
                        <div className="flex items-center gap-3">
                          {cat.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={cat.imageUrl}
                              alt={cat.name}
                              className="h-9 w-9 rounded-lg object-cover"
                            />
                          )}
                          <div>
                            <p className="font-medium">{cat.name}</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              /{cat.slug}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 pr-4 text-xs text-[var(--text-muted)]">
                        {cat.parentCategoryName || "Top-level"}
                      </td>
                      <td className="py-3 pr-4 text-xs">{cat.displayOrder}</td>
                      <td className="py-3 pr-4">
                        <button
                          type="button"
                          onClick={() => handleToggleActive(cat)}
                          className="cursor-pointer"
                        >
                          {cat.isActive ? (
                            <Badge variant="success">
                              <CheckCircle2 className="h-3 w-3" /> Active
                            </Badge>
                          ) : (
                            <Badge variant="default">
                              <XCircle className="h-3 w-3" /> Disabled
                            </Badge>
                          )}
                        </button>
                      </td>
                      <td className="py-3 pr-4 text-xs">
                        {cat.showInNavigation ? "Shown" : "Hidden"}
                      </td>
                      <td className="py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link
                            href={`/admin/categories/${cat._id}/edit`}
                            className="inline-flex items-center gap-1 rounded-md border border-[var(--border-hairline)] px-2.5 py-1 text-xs font-medium hover:bg-[var(--bg-surface)]"
                          >
                            <Edit3 className="h-3.5 w-3.5" /> Edit
                          </Link>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setDeleteTarget(cat);
                              setDependencyNote("");
                              setReassignId("");
                            }}
                          >
                            <Trash2 className="h-3.5 w-3.5 text-[#b43c32]" />
                          </Button>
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

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Delete category</DialogTitle>
            <DialogDescription>
              Deleting &ldquo;{deleteTarget?.name}&rdquo; checks for dependent subcategories, products, and articles first.
            </DialogDescription>
          </DialogHeader>
          {dependencyNote && (
            <div className="rounded-lg border border-[#efb9b3] bg-[#fbe9e7] p-3 text-xs text-[#8d2820]">
              {dependencyNote}
            </div>
          )}
          <div className="mt-3 space-y-2">
            <label className="text-xs font-medium text-[var(--text-muted)]">
              Reassign products & articles to (if dependencies exist):
            </label>
            <Select
              value={reassignId}
              onChange={(e) => setReassignId(e.target.value)}
            >
              <option value="">No reassignment</option>
              {categories
                .filter((c) => c._id !== deleteTarget?._id)
                .map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name}
                  </option>
                ))}
            </Select>
          </div>
          <div className="mt-5 flex justify-end gap-2">
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={confirmDelete}
              disabled={deleting}
            >
              {deleting ? "Deleting..." : "Delete category"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
