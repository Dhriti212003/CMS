import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { created } from "@/lib/response";
import { duplicateProductAsDraft } from "@/modules/products/service";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const copy = await duplicateProductAsDraft(id, admin);
    return created(copy, "Product duplicated as draft");
  } catch (error) {
    return handleApiError(error);
  }
}
