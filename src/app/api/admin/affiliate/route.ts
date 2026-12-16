import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  getAffiliateOverview,
  updateProductAffiliateLink,
  updateProductAffiliateSchema,
} from "@/modules/affiliate/service";

export async function GET() {
  try {
    await requireSuperAdmin();
    const data = await getAffiliateOverview();
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const { productId, ...rest } = body ?? {};
    const parsed = updateProductAffiliateSchema.parse(rest);
    const updated = await updateProductAffiliateLink(
      String(productId ?? ""),
      parsed,
      admin
    );
    return ok(updated, "Product affiliate link updated");
  } catch (error) {
    return handleApiError(error);
  }
}
