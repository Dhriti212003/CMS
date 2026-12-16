import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getAdminAccount, updateAdminProfile } from "@/modules/users/service";
import { updateProfileSchema } from "@/modules/users/validation";

export async function GET() {
  try {
    const admin = await requireSuperAdmin();
    const account = await getAdminAccount(admin.id);
    return ok(account);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const parsed = updateProfileSchema.parse(body);
    const updated = await updateAdminProfile(admin.id, parsed);
    return ok(updated, "Profile updated successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
