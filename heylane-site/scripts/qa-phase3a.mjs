#!/usr/bin/env node
// Phase 3a QA (docs/05-BUILD-PLAN.md → 3a). Dev-only: playwright-core + installed Chrome/Edge (HEYLANE_BROWSER to override).
//
//   pnpm qa:phase3a [baseUrl]        default http://localhost:4174
//   Build first: NEXT_PUBLIC_QA=1 NEXT_DIST_DIR=.next-qa pnpm build, serve .next-qa (.claude/launch.json → static-qa).
//   Works against `pnpm dev` (http://localhost:3000) too.
//
// Output: reference/qa/phase-3a/
//   posters/<page>-<1440|390>.png    full page, reduced motion (every demo shows its poster frame)
//   checks.json                      HTTP status, page errors, horizontal overflow, h1 count, page height, running-demo cap

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reference/qa/phase-3a');
const base = process.argv[2] ?? 'http://localhost:4174';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// [name, path]: the eight templates' example pages (business pages live under /business in the preview build)
const PAGES = [
  ['category-discover-cafes', '/discover/cafes/'],
  ['industry-industries-cafes', '/business/industries/cafes/'],
  ['feature-lane-vibes', '/lane-vibes/'],
  ['feature-heylane-chat', '/business/heylane-chat/'],
  ['hub-discover', '/discover/'],
  ['hub-industries', '/business/industries/'],
  ['city-bhubaneswar', '/bhubaneswar/'],
  ['form-book-demo', '/business/book-demo/'],
  ['legal-privacy', '/privacy/'],
  ['about', '/business/about/'],
];

const VIEW = {
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true },
};

async function launch() {
  const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  if (process.env.HEYLANE_BROWSER) return chromium.launch({ executablePath: process.env.HEYLANE_BROWSER, args });
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args });
    } catch {
      // next
    }
  }
  throw new Error('No Chrome or Edge found. Set HEYLANE_BROWSER.');
}

const browser = await launch();
await mkdir(join(out, 'posters'), { recursive: true });
const checks = {};
const only = process.env.QA_ONLY?.split(',');

for (const [name, path] of PAGES) {
  if (only && !only.includes(name)) continue;
  checks[name] = { path };
  for (const width of [1440, 390]) {
    const errors = [];
    const ctx = await browser.newContext({ ...VIEW[width], reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && errors.push(`console ${m.text()}`));
    const res = await page.goto(base + path, { waitUntil: 'load' });
    await page.evaluate(() => document.fonts.ready);
    await sleep(700);
    // Lazy images below the fold: scroll through once so they load before the shot
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    for (let y = 0; y < total; y += 700) {
      await page.evaluate((y) => window.scrollTo(0, y), y);
      await sleep(80);
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(400);
    await page.screenshot({ path: join(out, 'posters', `${name}-${width}.png`), fullPage: true });
    checks[name][width] = {
      status: res?.status(),
      h1: await page.locator('h1').count(),
      pageHeight: total,
      horizontalOverflow: await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth),
      errors: errors.filter((e) => !/404/.test(e)),
      notFoundLinks: undefined,
    };
    await ctx.close();
  }
}

// Motion: at most 2 demos run at once while scrolling through each page (1440, motion on)
for (const [name, path] of PAGES) {
  if (only && !only.includes(name)) continue;
  const ctx = await browser.newContext(VIEW[1440]);
  const page = await ctx.newPage();
  await page.goto(base + path, { waitUntil: 'load' });
  await sleep(900);
  const total = await page.evaluate(() => document.documentElement.scrollHeight);
  let max = 0;
  for (let y = 0; y < total; y += 400) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await sleep(250);
    max = Math.max(max, await page.evaluate(() => document.querySelectorAll('[data-stage][data-running]').length));
  }
  checks[name].maxRunningDemos = max;
  checks[name].demos = await page.evaluate(() => document.querySelectorAll('[data-stage]').length);
  await ctx.close();
}

await browser.close();
await writeFile(join(out, 'checks.json'), JSON.stringify(checks, null, 2));
console.log(JSON.stringify(checks, null, 1));
