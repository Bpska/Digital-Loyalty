import { randomInt } from 'node:crypto';
import type { Prisma, PrismaClient } from '@prisma/client';

type SqlExecutor = Pick<PrismaClient | Prisma.TransactionClient, '$queryRaw'>;

export const BUSINESS_CODE_REGEX = /^[1-9]\d{8}$/;

export function isValidBusinessCode(value: unknown): value is string {
  return typeof value === 'string' && BUSINESS_CODE_REGEX.test(value.trim());
}

/**
 * Concurrency-safe, database-backed allocator for permanent 9-digit Business IDs (100000000..999999999).
 * - Uses `allocated_business_codes` ledger with `ON CONFLICT DO NOTHING` so collisions never abort an
 *   enclosing PostgreSQL transaction and previously assigned codes are never reused.
 * - Idempotent for a given `businessId`: if `businessId` already has an assigned code, returns it.
 */
export async function allocateBusinessCode(db: SqlExecutor, businessId: string): Promise<string> {
  const existing = await db.$queryRaw<Array<{ business_code: string }>>`
    SELECT "business_code"
    FROM "allocated_business_codes"
    WHERE "business_id" = ${businessId}::uuid
    LIMIT 1
  `;
  if (existing[0]?.business_code) {
    return existing[0].business_code;
  }

  for (let attempt = 0; attempt < 64; attempt++) {
    const candidate = String(randomInt(100_000_000, 1_000_000_000));
    const inserted = await db.$queryRaw<Array<{ business_code: string }>>`
      INSERT INTO "allocated_business_codes" ("business_code", "business_id")
      VALUES (${candidate}, ${businessId}::uuid)
      ON CONFLICT DO NOTHING
      RETURNING "business_code"
    `;
    if (inserted[0]?.business_code) {
      return inserted[0].business_code;
    }

    const raceWinner = await db.$queryRaw<Array<{ business_code: string }>>`
      SELECT "business_code"
      FROM "allocated_business_codes"
      WHERE "business_id" = ${businessId}::uuid
      LIMIT 1
    `;
    if (raceWinner[0]?.business_code) {
      return raceWinner[0].business_code;
    }
  }

  throw new Error('Failed to allocate a unique 9-digit Business ID after maximum retries');
}
