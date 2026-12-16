import { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { performGlobalSearch } from "@/modules/search/service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const results = await performGlobalSearch({
      q: sp.get("q") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return ok(results);
  } catch (error) {
    return handleApiError(error);
  }
}
