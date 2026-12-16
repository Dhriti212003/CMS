import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getAdminAnalyticsSummary } from "@/modules/analytics/service";

export async function GET() {
  try {
    await requireSuperAdmin();
    const summary = await getAdminAnalyticsSummary();
    return ok(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
