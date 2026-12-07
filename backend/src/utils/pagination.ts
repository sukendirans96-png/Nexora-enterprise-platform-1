import { PaginationMeta } from '../types/api.types';

export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
}

export function parsePagination(pageRaw?: unknown, limitRaw?: unknown): PaginationParams {
  const page = Math.max(1, Number(pageRaw) || 1);
  const limit = Math.min(100, Math.max(1, Number(limitRaw) || 12));
  return {
    page,
    limit,
    skip: (page - 1) * limit,
  };
}

export function buildPaginationMeta(page: number, limit: number, total: number): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}
