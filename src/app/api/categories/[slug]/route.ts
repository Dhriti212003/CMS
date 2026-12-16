import { NextRequest } from "next/server";
import { handleApiError, NotFoundError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getActiveCategoryBySlug } from "@/modules/categories/service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const result = await getActiveCategoryBySlug(slug);
    if (!result) {
      throw new NotFoundError("Category not found.");
    }
    return ok(result);
  } catch (error) {
    return handleApiError(error);
  }
}
