#!/usr/bin/env node
// Phase 2 QA: business home section screenshots at 390 and 1440, a reduced-motion pass, a 360px
// overflow check, behaviour checks (pricing vs 01-PRODUCT.md, Pro first on mobile, tabs keyboard,
// pass builder, header theme switch) and the phase-2 carry-overs on the customer home (Local with
// the Konark wheel, the enamelled passes). Dev-only (playwright-core + installed Chrome or Edge).
//
//   pnpm qa:phase2 [baseUrl]        default http://localhost:4174
//   Build first with NEXT_PUBLIC_QA=1 NEXT_DIST_DIR=.next-qa pnpm build and serve .next-qa
//   (.claude/launch.json → static-qa). The business home is at /business/ in preview builds.
//
// Output: reference/qa/phase-2/

import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reference/qa/phase-2');
const base = process.argv[2] ?? 'http://localhost:4174';
const only = process.env.QA_ONLY?.split(',');
const run = (name) => !only || only.includes(name);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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

const viewports = {
  desktop: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  mobile: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

async function open(browser, kind, path = '/business/', extra = {}) {
  const ctx = await browser.newContext({ ...viewports[kind], ...extra });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`[${kind}] pageerror`, e.message));
  page.on('console', (m) => m.type() === 'error' && console.error(`[${kind}] console`, m.text()));
  await page.goto(base + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page };
}

async function scrollTo(page, y) {
  await page.evaluate((y) => {
    const l = window.__lenis;
    if (l) l.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, y);
}

async function topOf(page, sel) {
  return page.evaluate((sel) => {
    // First matching element that is displayed (some blocks have a mobile and a desktop copy)
    const el = [...document.querySelectorAll(sel)].find((e) => e.getClientRects().length > 0);
    return el ? el.getBoundingClientRect().top + window.scrollY : null;
  }, sel);
}

const SECTIONS = [
  ['01-hero', null, 0],
  ['02-question', '[aria-label="The question"]', -0.1],
  ['03-industries', '#industries', 0],
  ['04-builder', '#builder', 0],
  ['05-chat', '#chat', 0],
  ['06-connect', '[aria-labelledby="connect-h"]', 0],
  ['07-plans', '#plans', 0],
  ['07-plans-b-strip', '[data-strip]', -0.25],
  ['07-plans-c-compare', '.compare-wrap', -0.1],
  ['08-founding', '#founding', -0.2],
  ['09-footer', 'footer', 0],
];

async function shots(browser, kind) {
  const { ctx, page } = await open(browser, kind);
  await sleep(2500);
  const w = viewports[kind].viewport.width;
  const vh = viewports[kind].viewport.height;
  for (const [name, sel, offset] of SECTIONS) {
    const y = sel ? await topOf(page, sel) : 0;
    if (y == null) continue;
    const target = Math.max(0, y + offset * vh);
    await scrollTo(page, Math.max(0, target - 400));
    await sleep(400);
    await scrollTo(page, target);
    await sleep(2200);
    await page.screenshot({ path: join(out, `${name}-${w}.png`) });
    console.log(`  ✓ ${name}-${w}.png`);
  }
  // Mobile: pricing starts with Lane Pro
  if (kind === 'mobile') {
    const y = await topOf(page, '[data-plan-grid]');
    await scrollTo(page, y - 120);
    await sleep(1600);
    await page.screenshot({ path: join(out, `07-plans-pro-first-${w}.png`) });
    console.log(`  ✓ 07-plans-pro-first-${w}.png`);
  }
  await ctx.close();
}

async function customer(browser, kind) {
  const { ctx, page } = await open(browser, kind, '/');
  await sleep(2500);
  const w = viewports[kind].viewport.width;
  const vh = viewports[kind].viewport.height;
  const local = await topOf(page, '[aria-labelledby="local-h"]');
  const wheel = await topOf(page, '[data-wheel]');
  const passes = await topOf(page, '#passes');
  for (const [name, y] of [
    ['c-08-local-a', local],
    ['c-08-local-b-wheel', wheel - vh * 0.35],
    ['c-08-local-c-wheel-later', wheel - vh * 0.05],
    ['c-06-passes', passes + vh * 0.04],
  ]) {
    await scrollTo(page, Math.max(0, y - 400));
    await sleep(400);
    await scrollTo(page, y);
    await sleep(1800);
    await page.screenshot({ path: join(out, `${name}-${w}.png`) });
    console.log(`  ✓ ${name}-${w}.png`);
  }
  // Wheel rotation at two scroll positions (scrubbed, ≤ 120°)
  const rot = async () =>
    page.evaluate(() => {
      const m = getComputedStyle(document.querySelector('[data-wheel]')).transform;
      if (!m || m === 'none') return 0;
      const [a, b] = m.slice(m.indexOf('(') + 1, -1).split(',').map(Number);
      return Math.round((Math.atan2(b, a) * 180) / Math.PI);
    });
  await scrollTo(page, wheel - vh);
  await sleep(500);
  const r0 = await rot();
  await scrollTo(page, wheel);
  await sleep(500);
  const r1 = await rot();
  // Close-up of the wheel and of a pass card at full resolution
  const wheelEl = await page.$('[data-wheel]');
  await wheelEl.screenshot({ path: join(out, `c-konark-wheel-${w}.png`) });
  await scrollTo(page, passes + vh * 0.04);
  await sleep(1500);
  const card = await page.$('.pass-fan-card:last-child');
  await card.screenshot({ path: join(out, `c-pass-enamel-${w}.png`) });
  await ctx.close();
  return { wheelDegAtEntry: r0, wheelDegAtTop: r1 };
}

/** Header colours must switch in one frame: no transition on the bar or the logos */
async function headerSwitch(browser) {
  const { ctx, page } = await open(browser, 'desktop');
  await sleep(1500);
  const res = await page.evaluate(() => {
    const bar = document.querySelector('.site-header .header-bar');
    const logos = [...document.querySelectorAll('.site-header .logo-light, .site-header .logo-dark')];
    const cta = document.querySelector('.site-header .header-cta');
    const dur = (el) => getComputedStyle(el).transitionDuration;
    const prop = (el) => getComputedStyle(el).transitionProperty;
    return { bar: `${prop(bar)} ${dur(bar)}`, logos: logos.map((l) => `${prop(l)} ${dur(l)}`), cta: `${prop(cta)} ${dur(cta)}` };
  });
  // Frames either side of the hero's bottom edge
  const q = await topOf(page, '[aria-label="The question"]');
  for (const [name, y] of [
    ['header-a-night', q - 60],
    ['header-b-paper', q - 30],
  ]) {
    await scrollTo(page, y);
    await sleep(120);
    await page.screenshot({ path: join(out, `${name}-1440.png`), clip: { x: 0, y: 0, width: 1440, height: 120 } });
  }
  await ctx.close();
  return res;
}

/** Prices and plan order straight from the DOM, compared with 01-PRODUCT.md */
async function pricing(browser) {
  const expected = {
    'Lane Base': ['₹8,500', 'About ₹23 a day'],
    'Lane Growth': ['₹10,899', 'About ₹30 a day'],
    'Lane Pro': ['₹12,000', 'About ₹33 a day'],
    Custom: ['Let’s talk', 'Priced for your needs'],
  };
  const result = {};
  for (const kind of ['mobile', 'desktop']) {
    const { ctx, page } = await open(browser, kind, '/business/', { reducedMotion: 'reduce' });
    await sleep(800);
    const cards = await page.evaluate(() =>
      [...document.querySelectorAll('.plan-card')]
        .map((c) => ({ name: c.querySelector('h3').textContent, text: c.textContent, top: c.getBoundingClientRect().top, left: c.getBoundingClientRect().left }))
        // Cards on one row count as one row even when Lane Pro is raised 16px
        .sort((a, b) => (Math.abs(a.top - b.top) > 40 ? a.top - b.top : a.left - b.left)),
    );
    const mismatches = cards.filter((c) => !expected[c.name].every((s) => c.text.includes(s))).map((c) => c.name);
    const page2 = await page.evaluate(() => document.body.textContent);
    result[kind] = {
      visualOrder: cards.map((c) => c.name),
      proFirst: cards[0]?.name === 'Lane Pro',
      mismatches,
      bestValue: page2.includes('Best value'),
      delta: page2.includes('Only ₹1,101 more than Growth'),
      strip: page2.includes('Growth to Pro is only ₹1,101 more a year.'),
      mostPopular: /most popular/i.test(page2),
      strike: await page.evaluate(() => document.querySelectorAll('s, del, strike').length),
    };
    await ctx.close();
  }
  return result;
}

/** Tabs: arrow keys move selection; builder: picking options updates the pass */
async function behaviour(browser) {
  const { ctx, page } = await open(browser, 'desktop');
  await sleep(1500);
  const tab0 = page.locator('[role="tab"]').first();
  await tab0.focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await sleep(700);
  const tabs = await page.evaluate(() => ({
    selected: document.querySelector('[role="tab"][aria-selected="true"]')?.textContent,
    focused: document.activeElement?.textContent,
    visiblePanelH3: [...document.querySelectorAll('[role="tabpanel"]')].find((p) => !p.hidden)?.querySelector('h3')?.textContent,
    sub: [...document.querySelectorAll('[role="tabpanel"]')].find((p) => !p.hidden)?.querySelector('h3 + p')?.textContent ?? null,
  }));
  const y = await topOf(page, '#builder');
  await scrollTo(page, y);
  await sleep(800);
  await page.getByText('Free dessert', { exact: true }).click();
  await page.getByText('None', { exact: true }).click();
  await page.getByText('2,000', { exact: true }).click();
  await page.getByText('3 mo', { exact: true }).click();
  await sleep(900);
  const builder = await page.evaluate(() => document.querySelector('#builder [aria-live]')?.textContent);
  await page.screenshot({ path: join(out, '04-builder-changed-1440.png') });
  await ctx.close();
  return { tabs, builder };
}

async function overflow360(browser) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(base + '/business/', { waitUntil: 'load' });
  await sleep(1500);
  const res = await page.evaluate(async () => {
    const offenders = [];
    const max = document.documentElement.scrollHeight;
    for (let y = 0; y < max; y += 600) {
      window.scrollTo(0, y);
      await new Promise((r) => setTimeout(r, 60));
      for (const el of document.querySelectorAll('body *')) {
        const r = el.getBoundingClientRect();
        if (r.width && (r.right > window.innerWidth + 0.5 || r.left < -0.5)) {
          const clipped = el.closest('.overflow-hidden, [class*="overflow-hidden"], .overflow-x-auto, [class*="overflow-x-auto"], canvas');
          if (!clipped) offenders.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 60)}`);
        }
      }
    }
    return {
      scrollWidth: document.documentElement.scrollWidth,
      clientWidth: document.documentElement.clientWidth,
      offenders: [...new Set(offenders)].slice(0, 20),
    };
  });
  await page.screenshot({ path: join(out, 'overflow-360-plans.png') });
  await ctx.close();
  return res;
}

async function reduced(browser, kind) {
  const { ctx, page } = await open(browser, kind, '/business/', { reducedMotion: 'reduce' });
  await sleep(1500);
  const w = viewports[kind].viewport.width;
  for (const [name, sel] of [
    ['hero', null],
    ['question', '[aria-label="The question"]'],
    ['chat', '#chat'],
    ['plans', '#plans'],
  ]) {
    const y = sel ? await topOf(page, sel) : 0;
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await sleep(600);
    await page.screenshot({ path: join(out, `reduced-${name}-${w}.png`) });
  }
  await ctx.close();
  console.log(`  ✓ reduced motion ${w}`);
}

async function main() {
  await mkdir(out, { recursive: true });
  const browser = await launch();
  const report = {};
  try {
    if (run('shots')) {
      console.log('Business screenshots');
      await shots(browser, 'desktop');
      await shots(browser, 'mobile');
    }
    if (run('customer')) {
      console.log('Customer carry-overs');
      report.customerDesktop = await customer(browser, 'desktop');
      report.customerMobile = await customer(browser, 'mobile');
    }
    if (run('header')) report.header = await headerSwitch(browser);
    if (run('pricing')) report.pricing = await pricing(browser);
    if (run('behaviour')) report.behaviour = await behaviour(browser);
    if (run('overflow')) report.overflow360 = await overflow360(browser);
    if (run('reduced')) {
      console.log('Reduced motion');
      await reduced(browser, 'desktop');
      await reduced(browser, 'mobile');
    }
  } finally {
    await browser.close();
  }
  console.log(JSON.stringify(report, null, 2));
  if (!only) await writeFile(join(out, 'qa-report.json'), JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
