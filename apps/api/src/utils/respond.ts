import type { Response } from "express";
import type { ApiSuccess, PaginationMeta } from "@huurbaken/shared";

export function ok<T>(res: Response, data: T, meta?: PaginationMeta, status = 200): Response {
  const body: ApiSuccess<T> = meta ? { success: true, data, meta } : { success: true, data };
  return res.status(status).json(body);
}
export const created = <T>(res: Response, data: T): Response => ok(res, data, undefined, 201);

export const paginationMeta = (page: number, limit: number, total: number): PaginationMeta => ({
  page,
  limit,
  total,
  totalPages: Math.max(1, Math.ceil(total / limit)),
});
