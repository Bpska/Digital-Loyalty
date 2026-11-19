const fs = require('fs');
const path = require('path');

const routes = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../docs/routes_dump.json'), 'utf8'));

// Group routes by domain/prefix
routes.sort((a, b) => a.path.localeCompare(b.path) || a.method.localeCompare(b.method));

let md = '# HeyLane Backend API Route Map\n\n';
md += '> Generated from live controller annotations in `apps/api/src`.\n';
md += `> Total live endpoints: ${routes.length}\n\n`;

// Grouping
const groups = {
  'Customer & Public Mobile APIs': r => r.path.includes('/customer') || r.path.includes('/public') || r.path.includes('/checkins'),
  'Business / Merchant APIs': r => r.path.includes('/business') || r.path.includes('/salon') || r.path.includes('/kirana'),
  'Platform Admin & Tenancy APIs': r => r.path.includes('/admin') || r.path.includes('/tenancy') || r.path.includes('/branches') || r.path.includes('/app'),
  'Shared (Auth, Payments, Health) APIs': r => r.path.includes('/auth') || r.path.includes('/identity') || r.path.includes('/payments') || r.path.includes('/health'),
};

for (const [groupName, filterFn] of Object.entries(groups)) {
  const groupRoutes = routes.filter(filterFn);
  md += `## ${groupName} (${groupRoutes.length} endpoints)\n\n`;
  md += '| Method | Route Path | Controller / Source File | Handler Method | Auth? | Tenant? | Idempotent? |\n';
  md += '|---|---|---|---|:---:|:---:|:---:|\n';
  
  groupRoutes.forEach(r => {
    md += `| ${r.method} | \`${r.path}\` | \`${r.file}\` | \`${r.handler}\` | ${r.auth ? 'Yes' : 'No'} | ${r.tenantScoped ? 'Yes' : 'No'} | ${r.idempotent ? 'Yes' : 'No'} |\n`;
  });
  md += '\n';
}

fs.writeFileSync(path.resolve(__dirname, '../docs/API_ROUTE_MAP.md'), md);
console.log(`Successfully generated docs/API_ROUTE_MAP.md with ${routes.length} endpoints.`);
