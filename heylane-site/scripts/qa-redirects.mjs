#!/usr/bin/env node
// URL parity test against the real nginx container (or any host that serves the two sites).
//   node scripts/qa-redirects.mjs [customerBase] [businessBase] [hostRoutingBase]
//   defaults: http://localhost:2999  http://localhost:2998  http://localhost:2997 (the live compose ports)
// For every URL that was live on heylane.in and business.heylane.in (deploy/live-urls-*.txt), in both the
// trailing-slash and the bare form, it requires: 200, or ONE 301 that lands on a 200 (no chains).
// A 301 to the other site (https://heylane.in/...) is checked by its Location only. It also checks the host-header
// routing on the third base, a real 404 for an unknown path, and the new pages the sitemaps list.
import { readFileSync } from 'node:fs';
import http from 'node:http';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const [cust = 'http://localhost:2999', biz = 'http://localhost:2998', hosts = 'http://localhost:2997'] = process.argv.slice(2);
const lines = (f) => readFileSync(join(root, 'deploy', f), 'utf8').split('\n').map((l) => l.trim()).filter(Boolean);

function req(base, path, host) {
  return new Promise((ok, fail) => {
    const u = new URL(path, base);
    const r = http.request({ hostname: u.hostname, port: u.port, path: u.pathname + u.search, method: 'GET', headers: host ? { host } : {} }, (res) => {
      res.resume();
      res.on('end', () => ok({ status: res.statusCode, location: res.headers.location }));
    });
    r.on('error', fail);
    r.end();
  });
}

let failures = 0;
const rows = [];
const note = (ok, msg) => {
  rows.push(`${ok ? 'ok  ' : 'FAIL'} ${msg}`);
  if (!ok) failures++;
};

async function check(label, base, path, host) {
  const a = await req(base, path, host);
  if (a.status === 200) return note(true, `${label} ${path} -> 200`);
  if (a.status !== 301) return note(false, `${label} ${path} -> ${a.status}`);
  const loc = a.location ?? '';
  if (/^https?:\/\//.test(loc)) {
    // another site: must be the live customer origin; its own page is tested in the customer list
    return note(/^https:\/\/heylane\.in\//.test(loc), `${label} ${path} -> 301 ${loc} (other site)`);
  }
  const b = await req(base, loc, host);
  note(b.status === 200, `${label} ${path} -> 301 ${loc} -> ${b.status}${b.status === 200 ? '' : ' (chain or broken)'}`);
}

for (const [label, base, file, host] of [
  ['customer', cust, 'live-urls-customer.txt', undefined],
  ['business', biz, 'live-urls-business.txt', undefined],
  ['customer@host', hosts, 'live-urls-customer.txt', 'heylane.in'],
  ['business@host', hosts, 'live-urls-business.txt', 'business.heylane.in'],
]) {
  for (const p of lines(file)) {
    await check(label, base, p, host);
    if (p !== '/') await check(label, base, p.replace(/\/$/, ''), host);
  }
}

// every page in the new sitemaps answers 200 (robots/sitemap files are fetched as well)
for (const [label, base, host] of [['customer', cust], ['business', biz]]) {
  const sm = await fetch(new URL('/sitemap.xml', base)).then((r) => r.text()).catch(() => '');
  const locs = [...sm.matchAll(/<loc>https:\/\/[^/]+(\/[^<]*)<\/loc>/g)].map((m) => m[1]);
  note(locs.length > 0, `${label} sitemap lists ${locs.length} URLs`);
  for (const p of locs) {
    const r = await req(base, p, host);
    note(r.status === 200, `${label} sitemap ${p} -> ${r.status}`);
  }
  for (const f of ['/robots.txt', '/manifest.webmanifest', '/og.png', '/icons/' + label + '/favicon.ico']) {
    const r = await req(base, f);
    note(r.status === 200, `${label} ${f} -> ${r.status}`);
  }
  const nf = await req(base, '/this-page-does-not-exist/');
  note(nf.status === 404, `${label} unknown path -> ${nf.status} (must be a real 404)`);
}

console.log(rows.join('\n'));
console.log(`\n${rows.length - failures} of ${rows.length} checks passed${failures ? `, ${failures} FAILED` : ''}`);
process.exit(failures ? 1 : 0);
