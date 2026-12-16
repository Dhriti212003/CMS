import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { transitionProductStatus } from "@/modules/products/service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const updated = await transitionProductStatus(id, "DRAFT", admin);
    return ok(updated, "Product moved back to draft");
  } catch (error) {
    return handleApiError(error);
  }
}
