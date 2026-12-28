import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const migrationsDir = join(process.cwd(), 'prisma', 'migrations');
const versionPattern = /^\d{14}_[a-z0-9_]+$/;
const destructivePattern = /\b(DROP\s+TABLE|TRUNCATE\s+TABLE|TRUNCATE)\b/i;

const entries = readdirSync(migrationsDir)
  .filter((name) => {
    const full = join(migrationsDir, name);
    return statSync(full).isDirectory();
  })
  .sort();

const errors: string[] = [];
const warnings: string[] = [];
let prevVersion = '';

for (const dir of entries) {
  if (!versionPattern.test(dir)) {
    errors.push(`Invalid migration directory name "${dir}" (expected YYYYMMDDHHMMSS_snake_case)`);
    continue;
  }
  const version = dir.slice(0, 14);
  if (prevVersion && version <= prevVersion) {
    warnings.push(`Duplicate migration timestamp prefix: "${dir}" shares "${version}" (historical; avoid for new migrations)`);
  }
  prevVersion = version;

  const sqlPath = join(migrationsDir, dir, 'migration.sql');
  try {
    const content = readFileSync(sqlPath, 'utf8').trim();
    if (!content) {
      errors.push(`Empty migration.sql in "${dir}"`);
    } else if (destructivePattern.test(content) && !content.includes('allow-destructive')) {
      warnings.push(`Destructive SQL detected in "${dir}" (review before production deploy)`);
    }
  } catch {
    errors.push(`Missing migration.sql in "${dir}"`);
  }
}

if (warnings.length > 0) {
  console.warn(`Migration warnings (${warnings.length}):`);
  for (const w of warnings) console.warn(`  - ${w}`);
}

if (errors.length > 0) {
  console.error(`Migration verification failed (${errors.length} errors):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Verified ${entries.length} versioned migrations successfully (${warnings.length} warnings).`);
