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
    const updated = await transitionArticleStatus(id, "DRAFT", admin);
    return ok(updated, "Article moved back to draft");
  } catch (error) {
    return handleApiError(error);
  }
}
