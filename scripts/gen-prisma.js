const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const queryEngine = path.join(root, 'node_modules', '@prisma', 'engines', 'query_engine-windows.dll.node');
const schemaEngine = path.join(root, 'node_modules', '@prisma', 'engines', 'schema-engine-windows.exe');

console.log('Using Query Engine:', queryEngine);
console.log('Using Schema Engine:', schemaEngine);

const env = {
  ...process.env,
  PRISMA_QUERY_ENGINE_LIBRARY: queryEngine,
  PRISMA_SCHEMA_ENGINE_BINARY: schemaEngine,
};

try {
  execSync('npx prisma generate', {
    cwd: path.join(root, 'apps', 'api'),
    stdio: 'inherit',
    env,
  });
  console.log('SUCCESS: Prisma Client generated successfully!');
} catch (err) {
  console.error('Prisma generate error:', err);
  process.exit(1);
}
