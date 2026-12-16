import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  deleteArticleSafely,
  getArticleById,
  updateArticle,
} from "@/modules/articles/service";
import { articlePayloadSchema } from "@/modules/articles/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    const article = await getArticleById(id);
    return ok(article);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = articlePayloadSchema.parse(body);
    const updated = await updateArticle(id, parsed, admin);
    return ok(updated, "Article updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    await deleteArticleSafely(id, admin);
    return ok({ deleted: true }, "Article deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
