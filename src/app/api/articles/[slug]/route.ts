import { NextRequest } from "next/server";
import { handleApiError, NotFoundError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getPublicArticleBySlug } from "@/modules/articles/service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const article = await getPublicArticleBySlug(slug);
    if (!article) {
      throw new NotFoundError("Article not found.");
    }
    return ok(article);
  } catch (error) {
    return handleApiError(error);
  }
}
