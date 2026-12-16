import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  deleteCollectionSafely,
  getCollectionById,
  updateCollection,
} from "@/modules/collections/service";
import { collectionPayloadSchema } from "@/modules/collections/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    const col = await getCollectionById(id);
    return ok(col);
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
    const parsed = collectionPayloadSchema.parse(body);
    const updated = await updateCollection(id, parsed, admin);
    return ok(updated, "Collection updated successfully");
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
    await deleteCollectionSafely(id, admin);
    return ok({ deleted: true }, "Collection deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
