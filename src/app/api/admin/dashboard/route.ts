import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getAdminDashboardOverview } from "@/modules/dashboard/service";

export async function GET() {
  try {
    await requireSuperAdmin();
    const overview = await getAdminDashboardOverview();
    return ok(overview);
  } catch (error) {
    return handleApiError(error);
  }
}
