import { strict as assert } from 'node:assert';
import { config } from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Read-only local audit. Print aggregate counts/field names, never report values
// or account/venue identities. No seed data or schema changes are performed.
config({ path: '.env', quiet: true });
assert(['localhost', '127.0.0.1', '[::1]'].includes(new URL(process.env['DATABASE_URL'] ?? '').hostname));
const prisma = new PrismaClient();
const fields: Record<string, number> = {};
const reportPattern = /price.?report|reported.?price|per.?person|per.?head|spend.?range|price.?range|budget.?range/i;
let reportFields = 0;
function inspect(value: unknown, path: string): void {
  if (Array.isArray(value)) { for (const item of value) inspect(item, `${path}[]`); return; }
  if (!value || typeof value !== 'object') return;
  for (const [key, nested] of Object.entries(value)) {
    const name = `${path}.${key}`;
    if (/price|cost|budget|spend|report/i.test(key)) fields[name] = (fields[name] ?? 0) + 1;
    if (reportPattern.test(key)) reportFields++;
    inspect(nested, name);
  }
}

async function run() {
  const [branches, settings, packs, columns] = await Promise.all([
    prisma.branch.findMany({ select: { metadata: true } }),
    prisma.moduleSetting.findMany({ select: { settings: true } }),
    prisma.businessIndustryPack.findMany({ select: { settings: true } }),
    prisma.$queryRaw<Array<{ table_name: string; column_name: string }>>`
      SELECT table_name, column_name FROM information_schema.columns
      WHERE table_schema = 'public'
        AND (table_name ~* '(price.*report|report.*price|per_person|venue.*price)'
          OR column_name ~* '(price.*report|report.*price|per_person|spend_range|price_range|budget_range)')
      ORDER BY table_name, column_name`,
  ]);
  for (const row of branches) inspect(row.metadata, 'branch.metadata');
  for (const row of settings) inspect(row.settings, 'module.settings');
  for (const row of packs) inspect(row.settings, 'industryPack.settings');
  console.log(JSON.stringify({ readOnly: true, localDatabaseOnly: true,
    branchesInspected: branches.length, moduleSettingsInspected: settings.length,
    industryPackSettingsInspected: packs.length,
    priceReportFieldsFound: reportFields, matchingSchemaFields: columns,
    pricingRelatedMetadataFieldCounts: fields }));
  const venue = await prisma.branch.findFirst({ where: { deletedAt: null, business: { category: 'CAFE' } }, select: { id: true, businessId: true } });
  if (venue) {
    for (const route of ['place-profile', 'vibe']) {
      try {
        const query = new URLSearchParams({ businessId: venue.businessId, ...(route === 'place-profile' ? { branchId: venue.id } : {}) });
        const response = await fetch(`http://127.0.0.1:4000/api/v1/customer/${route}?${query}`, { signal: AbortSignal.timeout(5000) });
        const body = await response.json() as { data?: Record<string, unknown> };
        const data = body.data ?? body;
        console.log(JSON.stringify({ liveApiRoute: route, status: response.status,
          priceReportFields: Object.keys(data).filter(key => reportPattern.test(key)) }));
      } catch { console.log(JSON.stringify({ liveApiRoute: route, available: false })); }
    }
  }
}

run().catch(error => {
  console.error(JSON.stringify({ audit: 'failed', errorType: error?.constructor?.name }));
  process.exitCode = 1;
}).finally(() => prisma.$disconnect());
