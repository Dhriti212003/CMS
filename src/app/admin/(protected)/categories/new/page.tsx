import { listAdminCategories } from "@/modules/categories/service";
import { CategoryForm } from "@/components/admin/category-form";

export const dynamic = "force-dynamic";

export default async function NewCategoryPage() {
  const { items } = await listAdminCategories({ pageSize: 50 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Create Category</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Add a new top-level category or subcategory for organizing finds and buying guides.
        </p>
      </div>
      <CategoryForm allCategories={items} />
    </div>
  );
}
