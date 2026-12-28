import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';

export class PaginationQueryDto {
  @ApiPropertyOptional({ default: 1, minimum: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 25, minimum: 1, maximum: 100 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 25;

  @ApiPropertyOptional({ description: 'Opaque cursor for keyset pagination' })
  @IsOptional()
  @IsString()
  @MaxLength(256)
  cursor?: string;
}

export interface OffsetPaginatedResult<T> {
  items: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
}

export interface CursorPaginatedResult<T> {
  items: T[];
  meta: {
    limit: number;
    nextCursor: string | null;
    hasNextPage: boolean;
  };
}

export function normalizePagination(query?: PaginationQueryDto): {
  page: number;
  limit: number;
  skip: number;
  take: number;
} {
  const page = Math.max(1, Math.trunc(query?.page ?? 1));
  const limit = Math.min(100, Math.max(1, Math.trunc(query?.limit ?? 25)));
  return {
    page,
    limit,
    skip: (page - 1) * limit,
    take: limit,
  };
}

export function paginateOffset<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): OffsetPaginatedResult<T> {
  const safeLimit = Math.max(1, limit);
  const safePage = Math.max(1, page);
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  return {
    items,
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
      hasNextPage: safePage < totalPages,
      hasPreviousPage: safePage > 1,
    },
  };
}

export function paginateCursor<T>(
  fetchedPlusOne: T[],
  limit: number,
  getCursor: (item: T) => string,
): CursorPaginatedResult<T> {
  const safeLimit = Math.min(100, Math.max(1, limit));
  const hasNextPage = fetchedPlusOne.length > safeLimit;
  const items = hasNextPage ? fetchedPlusOne.slice(0, safeLimit) : fetchedPlusOne;
  const last = items[items.length - 1];
  return {
    items,
    meta: {
      limit: safeLimit,
      nextCursor: hasNextPage && last ? getCursor(last) : null,
      hasNextPage,
    },
  };
}
