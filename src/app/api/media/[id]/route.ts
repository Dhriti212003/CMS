import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedSuperAdmin } from "@/lib/authorization";
import { handleApiError } from "@/lib/errors";
import { getMediaBinaryForDelivery } from "@/modules/media/service";

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const admin = await getAuthenticatedSuperAdmin();
    const binary = await getMediaBinaryForDelivery(id, {
      isAdmin: Boolean(admin),
    });

    const etag = `"${crypto
      .createHash("sha1")
      .update(binary.data)
      .digest("hex")}"`;

    if (request.headers.get("if-none-match") === etag) {
      return new NextResponse(null, {
        status: 304,
        headers: {
          ETag: etag,
          "Cache-Control": admin
            ? "private, max-age=3600"
            : "public, max-age=86400, stale-while-revalidate=604800",
        },
      });
    }

    return new NextResponse(new Uint8Array(binary.data), {
      status: 200,
      headers: {
        "Content-Type": binary.mimeType,
        "Content-Length": String(binary.data.length),
        ETag: etag,
        "Cache-Control": admin
          ? "private, max-age=3600"
          : "public, max-age=86400, stale-while-revalidate=604800",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
