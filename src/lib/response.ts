import { NextResponse } from "next/server";

export interface PaginationMeta {
  page: number;
  pageSize: number;
  totalRecords: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export function ok<T>(data: T, message = "Success", status = 200): NextResponse {
  return NextResponse.json(
    {
      success: true,
      message,
      data,
    },
    { status }
  );
}

export function created<T>(data: T, message = "Created successfully"): NextResponse {
  return ok(data, message, 201);
}

export function paginated<T>(
  items: T[],
  meta: PaginationMeta,
  message = "Success"
): NextResponse {
  return NextResponse.json(
    {
      success: true,
      message,
      data: items,
      pagination: meta,
    },
    { status: 200 }
  );
}

export function buildPaginationMeta(
  page: number,
  pageSize: number,
  totalRecords: number
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(totalRecords / pageSize));
  return {
    page,
    pageSize,
    totalRecords,
    totalPages,
    hasNextPage: page < totalPages,
    hasPreviousPage: page > 1,
  };
}
