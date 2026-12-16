import { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors";
import { paginated } from "@/lib/response";
import { listPublicCollections } from "@/modules/collections/service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const result = await listPublicCollections({
      featuredOnly: sp.get("featured") === "true",
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return paginated(result.items, result.pagination);
  } catch (error) {
    return handleApiError(error);
  }
}
