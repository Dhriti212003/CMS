import { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors";
import { paginated } from "@/lib/response";
import { listPublicArticles } from "@/modules/articles/service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const result = await listPublicArticles({
      categorySlug: sp.get("category") ?? undefined,
      featuredOnly: sp.get("featured") === "true",
      tag: sp.get("tag") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return paginated(result.items, result.pagination);
  } catch (error) {
    return handleApiError(error);
  }
}
