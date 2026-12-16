import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  deleteProductSafely,
  getProductById,
  updateProduct,
} from "@/modules/products/service";
import { productPayloadSchema } from "@/modules/products/validation";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireSuperAdmin();
    const { id } = await context.params;
    const product = await getProductById(id);
    return ok(product);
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
    const parsed = productPayloadSchema.parse(body);
    const updated = await updateProduct(id, parsed, admin);
    return ok(updated, "Product updated successfully");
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
    await deleteProductSafely(id, admin);
    return ok({ deleted: true }, "Product deleted successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
