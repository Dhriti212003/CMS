import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { created, paginated } from "@/lib/response";
import {
  createCollection,
  listAdminCollections,
} from "@/modules/collections/service";
import { collectionPayloadSchema } from "@/modules/collections/validation";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin();
    const sp = request.nextUrl.searchParams;
    const result = await listAdminCollections({
      search: sp.get("q") ?? undefined,
      status: sp.get("status") ?? undefined,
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
    const parsed = collectionPayloadSchema.parse(body);
    const collection = await createCollection(parsed, admin);
    return created(collection, "Collection created successfully");
  } catch (error) {
    return handleApiError(error);
  }
}
