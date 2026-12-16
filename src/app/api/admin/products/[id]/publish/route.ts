import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { transitionProductStatus } from "@/modules/products/service";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    let version: number | undefined;
    try {
      const body = await request.json();
      if (typeof body?.version === "number") version = body.version;
    } catch {
      // Optional body
    }
    const updated = await transitionProductStatus(id, "PUBLISHED", admin, version);
    return ok(updated, "Product published successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
