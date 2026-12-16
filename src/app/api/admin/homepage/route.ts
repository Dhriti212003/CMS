import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import {
  getOrCreateSiteSettings,
  getPickerOptions,
  updateHomepageSections,
} from "@/modules/settings/service";
import { updateHomepageSchema } from "@/modules/settings/validation";

export async function GET() {
  try {
    await requireSuperAdmin();
    const [settings, pickers] = await Promise.all([
      getOrCreateSiteSettings(),
      getPickerOptions(),
    ]);
    return ok({
      homepageSections: settings.homepageSections,
      version: settings.version,
      pickers,
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const parsed = updateHomepageSchema.parse(body);
    const updated = await updateHomepageSections(parsed, admin);
    return ok(
      { homepageSections: updated.homepageSections, version: updated.version },
      "Homepage layout saved"
    );
  } catch (error) {
    return handleApiError(error);
  }
}
