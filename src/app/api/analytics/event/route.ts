import { NextRequest } from "next/server";
import { z } from "zod";
import { handleApiError } from "@/lib/errors";
import { ok } from "@/lib/response";
import { ANALYTICS_RESOURCE_TYPES } from "@/modules/analytics/model";
import { recordBoundedAnalyticsEvent } from "@/modules/analytics/service";

const eventSchema = z.object({
  resourceType: z.enum(ANALYTICS_RESOURCE_TYPES),
  resourceId: z.string().regex(/^[0-9a-fA-F]{24}$/),
  eventType: z.enum(["view", "affiliate_click"]),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = eventSchema.parse(body);
    await recordBoundedAnalyticsEvent(parsed);
    return ok({ recorded: true });
  } catch (error) {
    return handleApiError(error);
  }
}
