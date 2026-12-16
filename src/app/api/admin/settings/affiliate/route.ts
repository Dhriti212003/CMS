import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { updateAffiliateSettings } from "@/modules/settings/service";
import { updateAffiliateSettingsSchema } from "@/modules/settings/validation";

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const parsed = updateAffiliateSettingsSchema.parse(body);
    const updated = await updateAffiliateSettings(parsed, admin);
    return ok(updated.affiliateSettings, "Affiliate settings updated");
  } catch (error) {
    return handleApiError(error);
  }
}
