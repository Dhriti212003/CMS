import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { updateAnalyticsSettings } from "@/modules/settings/service";
import { updateAnalyticsSettingsSchema } from "@/modules/settings/validation";

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const parsed = updateAnalyticsSettingsSchema.parse(body);
    const updated = await updateAnalyticsSettings(parsed, admin);
    return ok(updated.analyticsSettings, "Analytics settings updated");
  } catch (error) {
    return handleApiError(error);
  }
}
