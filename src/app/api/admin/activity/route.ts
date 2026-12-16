import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { paginated } from "@/lib/response";
import { queryActivityLogs } from "@/modules/activity/service";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin();
    const sp = request.nextUrl.searchParams;
    const result = await queryActivityLogs({
      userId: sp.get("userId") ?? undefined,
      action: sp.get("action") ?? undefined,
      resourceType: sp.get("resourceType") ?? undefined,
      from: sp.get("from") ?? undefined,
      to: sp.get("to") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return paginated(result.items, result.pagination);
  } catch (error) {
    return handleApiError(error);
  }
}
