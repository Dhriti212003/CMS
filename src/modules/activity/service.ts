import mongoose from "mongoose";
import { connectDB } from "@/lib/db";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/response";
import { escapeRegex, isValidObjectId, parsePagination } from "@/lib/utils";
import { ActivityLogModel, type ActivityResourceType } from "./model";

export interface LogActivityInput {
  userId: string;
  actorName: string;
  action: string;
  resourceType: ActivityResourceType;
  resourceId?: string | null;
  description: string;
}

/**
 * Records an immutable administrative activity entry. Never throws to avoid
 * blocking a primary mutation if audit logging hits a transient error.
 */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    await connectDB();
    await ActivityLogModel.create({
      userId: new mongoose.Types.ObjectId(input.userId),
      actorName: input.actorName,
      action: input.action,
      resourceType: input.resourceType,
      resourceId: input.resourceId ?? null,
      description: input.description.slice(0, 500),
      timestamp: new Date(),
    });
  } catch (err) {
    console.error("[ActivityLog] Failed to record activity:", err);
  }
}

export interface ActivityFilterParams {
  userId?: string;
  action?: string;
  resourceType?: string;
  from?: string;
  to?: string;
  page?: string | number;
  pageSize?: string | number;
}

export interface SerializedActivityLog {
  _id: string;
  userId: string;
  actorName: string;
  action: string;
  resourceType: ActivityResourceType;
  resourceId: string | null;
  description: string;
  timestamp: string;
}

export async function queryActivityLogs(
  filters: ActivityFilterParams = {}
): Promise<{ items: SerializedActivityLog[]; pagination: PaginationMeta }> {
  await connectDB();
  const { page, pageSize, skip } = parsePagination(
    filters.page,
    filters.pageSize,
    20
  );

  const query: Record<string, unknown> = {};
  if (filters.userId && isValidObjectId(filters.userId)) {
    query.userId = new mongoose.Types.ObjectId(filters.userId);
  }
  if (filters.action && filters.action.trim()) {
    query.action = { $regex: escapeRegex(filters.action.trim()), $options: "i" };
  }
  if (filters.resourceType && filters.resourceType.trim()) {
    query.resourceType = filters.resourceType.trim().toUpperCase();
  }
  if (filters.from || filters.to) {
    const dateRange: Record<string, Date> = {};
    if (filters.from) {
      const fromDate = new Date(filters.from);
      if (!Number.isNaN(fromDate.getTime())) dateRange.$gte = fromDate;
    }
    if (filters.to) {
      const toDate = new Date(filters.to);
      if (!Number.isNaN(toDate.getTime())) {
        toDate.setHours(23, 59, 59, 999);
        dateRange.$lte = toDate;
      }
    }
    if (Object.keys(dateRange).length > 0) {
      query.timestamp = dateRange;
    }
  }

  const [docs, total] = await Promise.all([
    ActivityLogModel.find(query)
      .sort({ timestamp: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean(),
    ActivityLogModel.countDocuments(query),
  ]);

  const items: SerializedActivityLog[] = docs.map((d) => ({
    _id: d._id.toString(),
    userId: d.userId.toString(),
    actorName: d.actorName,
    action: d.action,
    resourceType: d.resourceType,
    resourceId: d.resourceId ?? null,
    description: d.description,
    timestamp: new Date(d.timestamp).toISOString(),
  }));

  return {
    items,
    pagination: buildPaginationMeta(page, pageSize, total),
  };
}
