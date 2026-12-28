#!/usr/bin/env node
// Phase 2.7 QA (reference/qa/phase-2.6/REVIEW.md → Phase 2.7). Dev-only: playwright-core + installed Chrome/Edge.
//
//   pnpm qa:phase2.7 [baseUrl]        default http://localhost:4174  (QA build: NEXT_PUBLIC_QA=1 NEXT_DIST_DIR=.next-qa pnpm build)
//
// Output: reference/qa/phase-2.7/
//   industries/<slug>-<1440|390>.png   every industry tab, to check that no face is covered
//   numbers.json                       tab-tap latency (1× and 4× CPU, median of 5), frames over 33ms
//                                      grouped by the section in view, Plans section height

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reference/qa/phase-2.7');
const base = process.argv[2] ?? 'http://localhost:4174';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const median = (a) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;

async function launch() {
  const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'];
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

const VIEW = {
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const PAGES = { customer: '/', business: '/business/' };

const PERF_INIT = () => {
  window.__perf = { frames: [], events: [] };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.events.push({ n: e.name, d: Math.round(e.duration), i: e.interactionId || 0 }))).observe({ type: 'event', durationThreshold: 16, buffered: true });
  window.__frames = (on) => {
    if (!on) return (window.__rec = false);
    window.__rec = true;
    let last = performance.now();
    const f = (t) => {
      window.__perf.frames.push({ gap: t - last, y: window.scrollY });
      last = t;
      if (window.__rec) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };
};

async function open(browser, width, path, extra = {}) {
  const ctx = await browser.newContext({ ...VIEW[width], ...extra });
  const page = await ctx.newPage();
  await page.addInitScript(PERF_INIT);
  await page.goto(base + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(1200);
  return { ctx, page };
}

async function industryShots(browser) {
  await mkdir(join(out, 'industries'), { recursive: true });
  for (const width of [1440, 390]) {
    const { ctx, page } = await open(browser, width, PAGES.business);
    const tabs = page.locator('#industries [role="tab"]');
    const n = await tabs.count();
    await page.locator('#industries').scrollIntoViewIfNeeded();
    for (let i = 0; i < n; i++) {
      await tabs.nth(i).click();
      await sleep(900);
      const slug = (await tabs.nth(i).textContent())?.trim().toLowerCase().replace(/[^a-z]+/g, '-');
      await page.locator('#industries [role="tabpanel"]:not([aria-hidden="true"])').first().screenshot({ path: join(out, 'industries', `${slug}-${width}.png`) });
    }
    await ctx.close();
  }
}

async function tapLatency(browser) {
  const res = {};
  for (const cpu of [1, 4]) {
    const { ctx, page } = await open(browser, 1440, PAGES.business);
    const cdp = await ctx.newCDPSession(page);
    await page.locator('#industries').scrollIntoViewIfNeeded();
    await sleep(900);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const tabs = page.locator('#industries [role="tab"]');
    const n = await tabs.count();
    const worst = [];
    for (let k = 0; k < 8; k++) {
      const i = (k * 3 + 1) % n;
      await page.evaluate(() => (window.__perf.events.length = 0));
      await tabs.nth(i).hover();
      await sleep(250); // the pre-decode on hover has a moment, as with a real pointer
      await tabs.nth(i).click();
      await sleep(900);
      const ev = await page.evaluate(() => window.__perf.events.slice());
      worst.push(ev.reduce((m, e) => Math.max(m, e.d), 0));
    }
    res[`cpu${cpu}`] = { medianMs: median(worst), worstMs: Math.max(...worst), all: worst };
    await ctx.close();
  }
  return res;
}

/** Wheel through a page at 4× CPU; frames over 33ms are grouped by the section whose box holds the viewport's middle */
async function frameOwners(browser, pageKey) {
  const { ctx, page } = await open(browser, 1440, PAGES[pageKey]);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const sections = await page.evaluate(() =>
    [...document.querySelectorAll('main > section, main > .pin-spacer')].map((s) => {
      const r = s.getBoundingClientRect();
      const inner = s.matches('.pin-spacer') ? s.querySelector('section') : s;
      return { id: inner?.id || inner?.getAttribute('aria-labelledby') || 'section', top: r.top + scrollY, bottom: r.bottom + scrollY };
    }),
  );
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await page.evaluate(() => window.__frames(true));
  await page.mouse.move(700, 450);
  for (let y = 0; y < total; y += 120) {
    await page.mouse.wheel(0, 120);
    await sleep(33);
  }
  await sleep(800);
  const frames = (await page.evaluate(() => (window.__frames(false), window.__perf.frames))).slice(2);
  await ctx.close();
  const owner = (y) => {
    const mid = y + 450;
    return sections.find((s) => mid >= s.top && mid < s.bottom)?.id ?? 'other';
  };
  const byId = {};
  let over = 0;
  for (const f of frames) {
    if (f.gap > 33) {
      over++;
      const id = owner(f.y);
      byId[id] = (byId[id] ?? 0) + 1;
    }
  }
  return { frames: frames.length, framesOver33: over, bySection: byId };
}

async function plansHeight(browser) {
  const { ctx, page } = await open(browser, 1440, PAGES.business);
  const h = await page.evaluate(() => Math.round(document.querySelector('#plans').getBoundingClientRect().height));
  await ctx.close();
  return h;
}

const browser = await launch();
await mkdir(out, { recursive: true });
const numbers = { base, when: new Date().toISOString() };
const only = process.env.QA_ONLY?.split(',');
const run = (n) => !only || only.includes(n);
if (run('industries')) await industryShots(browser);
if (run('taps')) numbers.tabTap = await tapLatency(browser);
if (run('plans')) numbers.plansSectionHeight1440 = await plansHeight(browser);
if (run('frames')) {
  numbers.frames4x = {};
  for (const k of Object.keys(PAGES)) numbers.frames4x[k] = await frameOwners(browser, k);
}
await browser.close();
await writeFile(join(out, process.env.QA_OUT ?? 'numbers.json'), JSON.stringify(numbers, null, 2));
console.log(JSON.stringify(numbers, null, 2));
