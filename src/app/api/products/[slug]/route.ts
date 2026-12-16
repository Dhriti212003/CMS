import { NextRequest } from "next/server";
import { handleApiError, NotFoundError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getPublicProductBySlug } from "@/modules/products/service";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const product = await getPublicProductBySlug(slug);
    if (!product) {
      throw new NotFoundError("Product not found.");
    }
    return ok(product);
  } catch (error) {
    return handleApiError(error);
  }
}
