import { getPickerOptions } from "@/modules/settings/service";
import { ArticleForm } from "@/components/admin/article-form";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const pickers = await getPickerOptions();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold">Write Buying Guide</h1>
        <p className="mt-1 text-sm text-[var(--text-muted)]">
          Create a helpful guide with rich text, images, comparison tables, and linked products.
        </p>
      </div>
      <ArticleForm
        categories={pickers.categories}
        products={pickers.products}
        collections={pickers.collections}
      />
    </div>
  );
}
