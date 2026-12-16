import { NextRequest } from "next/server";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { listActiveCategories } from "@/modules/categories/service";

export async function GET(request: NextRequest) {
  try {
    const sp = request.nextUrl.searchParams;
    const categories = await listActiveCategories({
      navigationOnly: sp.get("nav") === "true",
      featuredOnly: sp.get("featured") === "true",
    });
    return ok(categories);
  } catch (error) {
    return handleApiError(error);
  }
}
