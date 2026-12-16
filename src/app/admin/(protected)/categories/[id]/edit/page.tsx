import { notFound } from "next/navigation";
import {
  getCategoryById,
  listAdminCategories,
} from "@/modules/categories/service";
import { CategoryForm } from "@/components/admin/category-form";

export const dynamic = "force-dynamic";

export default async function EditCategoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const [category, all] = await Promise.all([
      getCategoryById(id),
      listAdminCategories({ pageSize: 50 }),
    ]);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Edit Category: {category.name}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Changes publish dynamically without rebuilding the website.
          </p>
        </div>
        <CategoryForm initial={category} allCategories={all.items} />
      </div>
    );
  } catch {
    notFound();
  }
}
