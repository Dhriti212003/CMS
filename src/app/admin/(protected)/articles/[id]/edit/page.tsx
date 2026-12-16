import { notFound } from "next/navigation";
import { getArticleById } from "@/modules/articles/service";
import { getPickerOptions } from "@/modules/settings/service";
import { ArticleForm } from "@/components/admin/article-form";

export const dynamic = "force-dynamic";

export default async function EditArticlePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  try {
    const [article, pickers] = await Promise.all([
      getArticleById(id),
      getPickerOptions(),
    ]);

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">
            Edit Buying Guide: {article.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--text-muted)]">
            Updates publish dynamically to the public blog.
          </p>
        </div>
        <ArticleForm
          initial={article}
          categories={pickers.categories}
          products={pickers.products}
          collections={pickers.collections}
        />
      </div>
    );
  } catch {
    notFound();
  }
}
