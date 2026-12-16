import { NextRequest } from "next/server";
import { requireSuperAdmin } from "@/lib/authorization";
import { handleApiError, ValidationError } from "@/lib/errors";
import { created, paginated } from "@/lib/response";
import {
  listMedia,
  processAndUploadMedia,
} from "@/modules/media/service";

export async function GET(request: NextRequest) {
  try {
    await requireSuperAdmin();
    const sp = request.nextUrl.searchParams;
    const result = await listMedia({
      search: sp.get("q") ?? undefined,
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
    const formData = await request.formData();

    const files = formData
      .getAll("files")
      .filter((item): item is File => item instanceof File);
    const single = formData.get("file");
    if (single instanceof File) {
      files.push(single);
    }

    if (files.length === 0) {
      throw new ValidationError("Please attach at least one image file.");
    }

    const altText = String(formData.get("altText") ?? "");
    const source = String(formData.get("source") ?? "");
    const licenseInformation = String(formData.get("licenseInformation") ?? "");
    const variant =
      formData.get("variant") === "editorial" ? "editorial" : "product";

    const uploaded = [];
    for (const file of files) {
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const saved = await processAndUploadMedia({
        buffer,
        originalFileName: file.name || "upload.jpg",
        mimeType: file.type,
        altText,
        source,
        licenseInformation,
        variant,
        actor: admin,
      });
      uploaded.push(saved);
    }

    return created(
      uploaded.length === 1 ? uploaded[0] : uploaded,
      `${uploaded.length} image(s) uploaded successfully`
    );
  } catch (error) {
    return handleApiError(error);
  }
}
