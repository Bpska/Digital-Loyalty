import { PrismaClient } from '@prisma/client';

const PARTITION_TARGETS = ['audit_logs', 'outbox_events', 'mobile_activity_events', 'audit_logs_partitioned_template'];
const MONTHS_AHEAD = 3;
const SAFE_IDENT = /^[a-z][a-z0-9_]{0,62}$/;
const SAFE_DATE = /^\d{4}-\d{2}-\d{2}$/;

function assertSafeIdent(ident: string): string {
  if (!SAFE_IDENT.test(ident)) {
    throw new Error(`Unsafe SQL identifier rejected: ${ident}`);
  }
  return ident;
}

async function main() {
  const prisma = new PrismaClient();
  try {
    const now = new Date();
    const targets: string[] = [];

    // Only touch tables that are actually declared as partitioned (relkind = 'p').
    for (const table of PARTITION_TARGETS) {
      const rows = await prisma.$queryRawUnsafe<Array<{ relkind: string }>>(
        `SELECT c.relkind FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace WHERE n.nspname = 'public' AND c.relname = $1 LIMIT 1`,
        table,
      );
      if (rows[0]?.relkind === 'p') targets.push(table);
    }

    if (targets.length === 0) {
      console.log('No partitioned parent tables found in public schema; skipping partition creation.');
      return;
    }

    for (const table of targets) {
      for (let offset = 0; offset <= MONTHS_AHEAD; offset++) {
        const dt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
        const nextDt = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset + 1, 1));
        const suffix = `${dt.getUTCFullYear()}_${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
        const safeTable = assertSafeIdent(table);
        const safePartName = assertSafeIdent(`${safeTable}_${suffix}`);
        const fromStr = dt.toISOString().slice(0, 10);
        const toStr = nextDt.toISOString().slice(0, 10);
        if (!SAFE_DATE.test(fromStr) || !SAFE_DATE.test(toStr)) {
          throw new Error('Invalid partition boundary date');
        }
        await prisma.$executeRawUnsafe(
          `CREATE TABLE IF NOT EXISTS "${safePartName}" PARTITION OF "${safeTable}" FOR VALUES FROM ('${fromStr}') TO ('${toStr}')`,
        );
        console.log(`Ensured partition ${safePartName} [${fromStr} .. ${toStr})`);
      }
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
