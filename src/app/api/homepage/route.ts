import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { getHomepagePublicData } from "@/modules/settings/service";

export async function GET() {
  try {
    const data = await getHomepagePublicData();
    return ok(data);
  } catch (error) {
    return handleApiError(error);
  }
}
