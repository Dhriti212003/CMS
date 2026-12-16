import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { transitionArticleStatus } from "@/modules/articles/service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const updated = await transitionArticleStatus(id, "PUBLISHED", admin);
    return ok(updated, "Article published");
  } catch (error) {
    return handleApiError(error);
  }
}
