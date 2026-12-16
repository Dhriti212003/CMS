import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  deleteCategorySafely,
  getCategoryById,
  updateCategory,
} from "@/modules/categories/service";
import { categoryPayloadSchema } from "@/modules/categories/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    const category = await getCategoryById(id);
    return ok(category);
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
    const parsed = categoryPayloadSchema.parse(body);
    const updated = await updateCategory(id, parsed, admin);
    return ok(updated, "Category updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const reassignTo = request.nextUrl.searchParams.get("reassignTo");
    await deleteCategorySafely(id, admin, reassignTo);
    return ok({ deleted: true }, "Category deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
