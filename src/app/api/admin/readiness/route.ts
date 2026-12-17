import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getAmazonReadinessSnapshot } from "@/modules/readiness/service";

export async function GET() {
  try {
    await requireSuperAdmin();
    const snapshot = await getAmazonReadinessSnapshot();
    return ok(snapshot);
  } catch (error) {
    return handleApiError(error);
  }
}
