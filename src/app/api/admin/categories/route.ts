import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { created, paginated } from "@/lib/response";
import {
  createCategory,
  listAdminCategories,
} from "@/modules/categories/service";
import { categoryPayloadSchema } from "@/modules/categories/validation";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin();
    const sp = request.nextUrl.searchParams;
    const result = await listAdminCategories({
      search: sp.get("q") ?? undefined,
      isActive: sp.get("isActive") ?? undefined,
      page: sp.get("page") ?? undefined,
      pageSize: sp.get("pageSize") ?? undefined,
    });
    return paginated(result.items, result.pagination);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const admin = await requireSuperAdmin();
    const body = await request.json();
    const parsed = categoryPayloadSchema.parse(body);
    const category = await createCategory(parsed, admin);
    return created(category, "Category created successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
