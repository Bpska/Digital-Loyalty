import type { Prisma } from '@prisma/client';
import type { PrismaService } from './prisma.service';

/**
 * Runs start-up table creation one server at a time. `CREATE TABLE IF NOT EXISTS` still fails when
 * two copies of the API start together, which stopped one of them from booting.
 */
export async function withSchemaLock(db: PrismaService, work: (tx: Prisma.TransactionClient) => Promise<void>) {
  if (typeof db.$transaction !== 'function') return work(db);
  await db.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('runtime-schema'))`;
    await work(tx);
  }, { maxWait: 60_000, timeout: 60_000 });
}
