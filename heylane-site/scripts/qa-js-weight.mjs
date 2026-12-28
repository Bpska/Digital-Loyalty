#!/usr/bin/env node
// JS weight per page (gzip KB of every script fetched on load + 4s idle, with and without scrolling).
//   pnpm build:sites && node scripts/qa-js-weight.mjs [label]   -> reference/qa/phase-4b/js-weight-<label>.json
import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, launchChrome, ports, PAGES } from './lib-static.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const label = process.argv[2] ?? 'after';
const out = join(root, 'reference/qa/phase-4b');
await mkdir(out, { recursive: true });
const servers = await Promise.all(['customer', 'business'].map((s) => serve(join(root, 'out', s), ports[s])));
const browser = await launchChrome();
const res = {};
for (const site of ['customer', 'business']) {
  const extra = site === 'customer' ? ['/discover/cafes/', '/lane-vibes/', '/privacy/'] : ['/about/', '/privacy/'];
  for (const path of [...PAGES[site], ...extra]) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true });
    const page = await ctx.newPage();
    const files = new Map();
    page.on('response', async (r) => {
      const u = r.url();
      if (!/\.js(\?|$)/.test(u)) return;
      try {
        const b = await r.body();
        const t = b.toString('utf8');
        const tags = [['WebGLRenderer', 'three'], ['ScrollTrigger', 'gsap+ST'], ['MotionPathPlugin', 'MotionPath'], ['CustomEase', 'CustomEase'], ['smoothWheel', 'lenis'], ['maplibre', 'maplibre']].filter(([k]) => t.includes(k)).map(([, n]) => n).join('+');
        files.set(u.replace(/^.*\/_next\/static\/chunks\//, '') + (tags ? ` [${tags}]` : ''), gzipSync(b).length);
      } catch {}
    });
    await page.goto(`http://localhost:${ports[site]}${path}`, { waitUntil: 'load' });
    await page.waitForTimeout(4000);
    const kb = (m) => Math.round([...m.values()].reduce((a, b) => a + b, 0) / 102.4) / 10;
    res[`${site}${path}`] = { jsKB: kb(files), scripts: files.size, three: [...files.keys()].some((k) => k.includes('[three')), chunks: Object.fromEntries([...files].map(([k, v]) => [k, Math.round(v / 102.4) / 10])) };
    await ctx.close();
  }
}
await browser.close();
servers.forEach((s) => s.close());
await writeFile(join(out, `js-weight-${label}.json`), JSON.stringify(res, null, 2));
console.table(Object.fromEntries(Object.entries(res).map(([k, v]) => [k, { jsKB: v.jsKB, scripts: v.scripts, three: v.three }])));
