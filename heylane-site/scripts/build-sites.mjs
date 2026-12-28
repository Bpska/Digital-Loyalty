#!/usr/bin/env node
// Builds the two static sites and writes them to out/customer (heylane.in) and out/business
// (business.heylane.in, served from its own root).
//
//   pnpm build:sites            both sites
//   pnpm build:sites customer   one site
//
// Each site is a separate `next build` with NEXT_PUBLIC_SITE_AUDIENCE set, so its home is `/`, its
// links to the other site are absolute, and its canonicals, sitemap and robots name its own domain.
// Preview-only routes (/business/*, /dev/*) are removed from the copied output.
// Set NEXT_PUBLIC_INDEXING=on for the production build once launch is approved (lib/site.ts).

import { spawnSync } from 'node:child_process';
import { cp, mkdir, readdir, rm } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const wanted = process.argv.slice(2);
const audiences = wanted.length ? wanted : ['customer', 'business'];
// Preview-only routes, plus public/fonts (next/font serves its own hashed copies from /_next/static/media)
const PREVIEW_ONLY = new Set(['business', 'dev', 'fonts']);

for (const aud of audiences) {
  if (aud !== 'customer' && aud !== 'business') throw new Error(`Unknown site "${aud}"`);
  const dist = `.next-${aud}`;
  const env = { ...process.env, NEXT_PUBLIC_SITE_AUDIENCE: aud, NEXT_DIST_DIR: dist };
  await rm(join(root, dist), { recursive: true, force: true });
  console.log(`\n== Building ${aud} ==`);
  const next = join(root, 'node_modules/next/dist/bin/next');
  for (const cmd of [[next, 'build'], [join(root, 'scripts/check-rendered.mjs')]]) {
    const r = spawnSync(process.execPath, cmd, { cwd: root, env, stdio: 'inherit' });
    if (r.status !== 0) process.exit(r.status ?? 1);
  }
  const target = join(root, 'out', aud);
  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  for (const e of await readdir(join(root, dist), { withFileTypes: true })) {
    if (PREVIEW_ONLY.has(e.name)) continue;
    await cp(join(root, dist, e.name), join(target, e.name), { recursive: true });
  }
  // Each site ships only its own icons
  await rm(join(target, 'icons', aud === 'customer' ? 'business' : 'customer'), { recursive: true, force: true });
  console.log(`-> out/${aud}`);
}
