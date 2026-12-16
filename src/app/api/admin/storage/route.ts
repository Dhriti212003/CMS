import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getStorageSummary } from "@/modules/media/service";

export async function GET() {
  try {
    await requireSuperAdmin();
    const summary = await getStorageSummary();
    return ok(summary);
  } catch (error) {
    return handleApiError(error);
  }
}
