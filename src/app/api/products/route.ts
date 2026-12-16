import { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors";
import { paginated } from "@/lib/response";
import { listPublicProducts } from "@/modules/products/service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const result = await listPublicProducts({
      search: sp.get("q") ?? undefined,
      categorySlug: sp.get("category") ?? undefined,
      subcategorySlug: sp.get("subcategory") ?? undefined,
      collectionSlug: sp.get("collection") ?? undefined,
      tag: sp.get("tag") ?? undefined,
      featuredOnly: sp.get("featured") === "true",
      trendingOnly: sp.get("trending") === "true",
      sort: sp.get("sort") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return paginated(result.items, result.pagination);
  } catch (error) {
    return handleApiError(error);
  }
}
