import { NextRequest } from "next/server";
import { handleApiError, NotFoundError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getPublicCollectionBySlug } from "@/modules/collections/service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const data = await getPublicCollectionBySlug(slug);
    if (!data) {
      throw new NotFoundError("Collection not found.");
    }
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
