const fs = require('fs');
const path = require('path');

const srcDir = path.resolve(__dirname, '../apps/api/src');

function walk(dir) {
  let results = [];
  const list = fs.readdirSync(dir);
  list.forEach(file => {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat && stat.isDirectory()) {
      results = results.concat(walk(fullPath));
    } else if (file.endsWith('.ts') && !file.endsWith('.spec.ts')) {
      results.push(fullPath);
    }
  });
  return results;
}

const files = walk(srcDir);
const routes = [];

files.forEach(file => {
  const content = fs.readFileSync(file, 'utf8');
  if (!content.includes('@Controller')) return;

  // Find controller prefix
  const controllerMatch = content.match(/@Controller\s*\(\s*(\[[^\]]+\]|'[^']*'|`[^`]*`|"[^"]*")?\s*\)/);
  if (!controllerMatch) return;

  let prefixRaw = controllerMatch[1] || '';
  let prefixes = [''];
  if (prefixRaw.startsWith('[')) {
    prefixes = prefixRaw.replace(/[\[\]'"\s]/g, '').split(',').filter(Boolean);
  } else if (prefixRaw) {
    prefixes = [prefixRaw.replace(/['"`]/g, '')];
  }

  // Find methods: @Get, @Post, @Put, @Patch, @Delete
  const methodRegex = /@(Get|Post|Put|Patch|Delete)\s*\(\s*(['"`][^'"`]*['"`])?\s*\)[\s\S]*?(?:async\s+)?([a-zA-Z0-9_]+)\s*\(/g;
  let m;
  while ((m = methodRegex.exec(content)) !== null) {
    const verb = m[1].toUpperCase();
    const subPath = m[2] ? m[2].replace(/['"`]/g, '') : '';
    const fnName = m[3];
    
    // Check decorators before this method
    const methodIndex = m.index;
    const snippetBefore = content.substring(Math.max(0, methodIndex - 400), methodIndex);
    const isPublic = snippetBefore.includes('@Public(') || snippetBefore.includes('@PublicRoute(') || snippetBefore.includes('@Public()');
    const isIdempotent = snippetBefore.includes('IdempotencyKey') || snippetBefore.includes('idempotency') || snippetBefore.includes('Idempotent');
    const isTenantScoped = content.includes('RequirePack') || content.includes('TenantContext') || content.includes(':propertyId') || fullPathCheck(prefixes, subPath);

    prefixes.forEach(p => {
      let fullPath = ('/' + p + '/' + subPath).replace(/\/+/g, '/').replace(/\/$/, '');
      if (fullPath === '') fullPath = '/';
      
      const isBusiness = fullPath.startsWith('/business') || fullPath.startsWith('/tenancy') || fullPath.startsWith('/branches');

      routes.push({
        method: verb,
        path: '/api/v1' + (fullPath === '/' ? '' : fullPath),
        handler: fnName,
        file: path.relative(path.resolve(__dirname, '..'), file).replace(/\\/g, '/'),
        auth: !isPublic,
        tenantScoped: isBusiness || fullPath.includes(':propertyId'),
        idempotent: isIdempotent || (verb === 'POST' && (fullPath.includes('order') || fullPath.includes('booking') || fullPath.includes('payment') || fullPath.includes('bill')))
      });
    });
  }
});

function fullPathCheck(prefixes, subPath) {
  return prefixes.some(p => p.startsWith('business') || p.startsWith('tenancy') || p.startsWith('branches'));
}

console.log('Found ' + routes.length + ' endpoints.');
fs.writeFileSync(path.resolve(__dirname, '../docs/routes_dump.json'), JSON.stringify(routes, null, 2));
