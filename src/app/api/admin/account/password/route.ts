import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { changeAdminPassword } from "@/modules/users/service";
import { changePasswordSchema } from "@/modules/users/validation";

export async function PATCH(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const parsed = changePasswordSchema.parse(body);
    const result = await changeAdminPassword(admin.id, parsed);
    return ok(
      result,
      "Password updated. Please sign in again with your new password."
    );
  } catch (error) {
    return handleApiError(error);
  }
}
