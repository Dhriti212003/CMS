import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { verifyMediaRights } from "@/modules/media/service";
import { verifyMediaSchema } from "@/modules/media/validation";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await requireSuperAdmin();
    const { id } = await context.params;
    const body = await request.json();
    const parsed = verifyMediaSchema.parse(body);
    const updated = await verifyMediaRights(id, parsed, admin);
    return ok(
      updated,
      parsed.status === "VERIFIED"
        ? "Image rights verified for public use."
        : parsed.status === "REJECTED"
          ? "Image rights rejected."
          : "Image rights verification reset to pending."
    );
  } catch (error) {
    return handleApiError(error);
  }
}
