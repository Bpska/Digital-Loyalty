#!/usr/bin/env node
// Screenshots the 3D hero logo (customer home) at 1440 and 390, for before/after comparison of geometry changes.
//   node scripts/qa-hero-shots.mjs <label>  ->  reference/qa/phase-4c/hero-<label>-<vp>.png (and a close crop of the symbol)
import { join } from 'node:path';
import { serve, launchChrome, ports } from './lib-static.mjs';

const label = process.argv[2] ?? 'after';
const s = await serve(join(process.cwd(), 'out/customer'), ports.customer);
const b = await launchChrome();
for (const [vp, size] of [['1440', { width: 1440, height: 900 }], ['390', { width: 390, height: 844 }]]) {
  const ctx = await b.newContext({ viewport: size, deviceScaleFactor: 2 });
  const p = await ctx.newPage();
  await p.goto(`http://localhost:${ports.customer}/?webgl=force`, { waitUntil: 'load' });
  await p.waitForFunction(() => document.documentElement.classList.contains('has-3d'), null, { timeout: 15000 }).catch(() => {});
  await p.waitForTimeout(1500);
  await p.screenshot({ path: join(process.cwd(), `reference/qa/phase-4c/hero-${label}-${vp}.png`) });
  const box = await p.locator('[data-anchor="hero-stage"]').boundingBox();
  if (box) await p.screenshot({ path: join(process.cwd(), `reference/qa/phase-4c/hero-${label}-${vp}-symbol.png`), clip: { x: Math.max(0, box.x), y: Math.max(0, box.y), width: Math.min(box.width, size.width), height: Math.min(box.height, size.height) } });
  await ctx.close();
}
s.close();
await b.close();
