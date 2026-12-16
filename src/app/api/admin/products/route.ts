import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { created, paginated } from "@/lib/response";
import { createProduct, listAdminProducts } from "@/modules/products/service";
import { productPayloadSchema } from "@/modules/products/validation";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin();
    const sp = request.nextUrl.searchParams;
    const result = await listAdminProducts({
      search: sp.get("q") ?? undefined,
      categoryId: sp.get("categoryId") ?? undefined,
      status: sp.get("status") ?? undefined,
      affiliateStatus: sp.get("affiliateStatus") ?? undefined,
      sort: sp.get("sort") ?? undefined,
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
    const parsed = productPayloadSchema.parse(body);
    const product = await createProduct(parsed, admin);
    return created(product, "Product created successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
