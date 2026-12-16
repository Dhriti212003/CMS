import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  deleteMediaSafely,
  getMediaMetadataById,
  getMediaReferences,
  updateMediaMetadata,
} from "@/modules/media/service";
import { updateMediaSchema } from "@/modules/media/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    const [media, references] = await Promise.all([
      getMediaMetadataById(id),
      getMediaReferences(id),
    ]);
    return ok({ media, references });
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
    const parsed = updateMediaSchema.parse(body);
    const updated = await updateMediaMetadata(id, parsed, admin);
    return ok(updated, "Image metadata updated");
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
    await deleteMediaSafely(id, admin);
    return ok({ deleted: true }, "Image deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
