const path = require('path');
const { execSync } = require('child_process');

const root = path.resolve(__dirname, '..');
const env = { ...process.env };

if (process.platform === 'win32') {
  const engines = path.join(root, 'node_modules', '@prisma', 'engines');
  env.PRISMA_QUERY_ENGINE_LIBRARY = path.join(engines, 'query_engine-windows.dll.node');
  env.PRISMA_SCHEMA_ENGINE_BINARY = path.join(engines, 'schema-engine-windows.exe');

  console.log('Using Query Engine:', env.PRISMA_QUERY_ENGINE_LIBRARY);
  console.log('Using Schema Engine:', env.PRISMA_SCHEMA_ENGINE_BINARY);
}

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
