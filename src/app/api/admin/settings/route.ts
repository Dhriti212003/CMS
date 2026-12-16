import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  getOrCreateSiteSettings,
  updateSiteSettings,
} from "@/modules/settings/service";
import { updateSettingsSchema } from "@/modules/settings/validation";

export async function GET() {
  try {
    await requireSuperAdmin();
    const settings = await getOrCreateSiteSettings();
    return ok(settings);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const parsed = updateSettingsSchema.parse(body);
    const updated = await updateSiteSettings(parsed, admin);
    return ok(updated, "Website settings saved");
  } catch (error) {
    return handleApiError(error);
  }
}
