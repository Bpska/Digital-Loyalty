#!/usr/bin/env node
// Phase 4b QA. Dev-only: playwright-core + installed Chrome/Edge, plus the Playwright WebKit and Firefox builds
// if they are installed (no browser is downloaded). axe-core is NOT a project dependency: set HEYLANE_QA_TOOLS to a
// folder where `npm i axe-core` has been run.
//   pnpm build:sites && node scripts/qa-phase4b.mjs axe | keys | browsers | inp | all
// Output: reference/qa/phase-4b/{axe.json,keyboard.json,browsers.json,shots/}

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { devices, firefox, webkit } from 'playwright-core';
import { launchChrome, ports, serve } from './lib-static.mjs';
import { existsSync } from 'node:fs';

// Newest installed Playwright WebKit/Firefox build (playwright-core 1.65 wants newer revisions than may be installed;
// HEYLANE_WEBKIT / HEYLANE_FIREFOX override). Nothing is downloaded.
function installed(prefix, exe) {
  const base = join(process.env.LOCALAPPDATA ?? '', 'ms-playwright');
  try {
    const dirs = readdirSync(base).filter((d) => d.startsWith(prefix + '-')).sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]));
    for (const d of dirs) if (existsSync(join(base, d, exe))) return join(base, d, exe);
  } catch {}
  return undefined;
}
const webkitExe = process.env.HEYLANE_WEBKIT ?? installed('webkit', 'Playwright.exe');
const firefoxExe = process.env.HEYLANE_FIREFOX ?? installed('firefox', 'firefox/firefox.exe');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reference/qa/phase-4b');
await mkdir(join(out, 'shots'), { recursive: true });
const mode = process.argv[2] ?? 'all';
const want = (m) => mode === 'all' || mode === m;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cur = '';
  let q = false;
  text = text.replace(/^﻿/, '');
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"' && text[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (c === '"') q = false;
      else cur += c;
    } else if (c === '"') q = true;
    else if (c === ',') {
      row.push(cur);
      cur = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cur);
      cur = '';
      if (row.length > 1) rows.push(row);
      row = [];
    } else cur += c;
  }
  const [h, ...r] = rows;
  return r.map((x) => Object.fromEntries(h.map((k, i) => [k, x[i] ?? ''])));
}
const sitemap = parseCsv(await readFile(join(root, 'reference/sitemap.csv'), 'utf8'));
const pages = sitemap.map((r) => {
  const u = new URL(r.url);
  return { site: u.hostname.startsWith('business.') ? 'business' : 'customer', path: u.pathname };
});
const servers = await Promise.all(['customer', 'business'].map((s) => serve(join(root, 'out', s), ports[s])));
const url = (site, path) => `http://localhost:${ports[site]}${path}`;

async function settle(page) {
  await page.waitForLoadState('load');
  await sleep(1200);
  // Scroll through once so lazy content and scroll-driven states exist, then back to the top
  const h = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < h; y += 700) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await sleep(40);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(500);
}

if (want('axe')) {
  const tools = process.env.HEYLANE_QA_TOOLS;
  if (!tools) throw new Error('Set HEYLANE_QA_TOOLS');
  const axeSrc = await readFile(createRequire(join(tools, 'x.js')).resolve('axe-core/axe.min.js'), 'utf8');
  const browser = await launchChrome();
  const res = [];
  for (const [vp, size] of [
    ['1440', { width: 1440, height: 900 }],
    ['390', { width: 390, height: 844 }],
  ]) {
    for (const reduced of [false, true]) {
      if (reduced && vp === '1440') continue; // reduced motion once, at 390
      for (const p of pages) {
        const ctx = await browser.newContext({ viewport: size, reducedMotion: reduced ? 'reduce' : 'no-preference', isMobile: vp === '390' });
        const page = await ctx.newPage();
        await page.goto(url(p.site, p.path));
        await settle(page);
        await page.evaluate(axeSrc);
        const r = await page.evaluate(() =>
          axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] } }),
        );
        for (const v of r.violations) {
          res.push({
            page: `${p.site}${p.path}`,
            vp,
            reduced,
            id: v.id,
            impact: v.impact,
            nodes: v.nodes.length,
            sample: v.nodes.slice(0, 2).map((n) => n.html.slice(0, 140) + ' :: ' + (n.any[0]?.message ?? n.all[0]?.message ?? '').slice(0, 130)),
          });
        }
        await ctx.close();
      }
    }
  }
  await browser.close();
  const bad = res.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  await writeFile(join(out, 'axe.json'), JSON.stringify({ pages: pages.length, serious_critical: bad.length, other: res.length - bad.length, violations: res }, null, 2));
  console.log(`axe: ${pages.length} pages, ${bad.length} serious/critical, ${res.length - bad.length} moderate/minor`);
  for (const v of bad.slice(0, 25)) console.log(' ', v.page, v.vp, v.reduced ? 'reduced' : '', v.id, v.impact, v.sample[0]);
  const byId = {};
  for (const v of res.filter((x) => x.impact !== 'serious' && x.impact !== 'critical')) byId[v.id] = (byId[v.id] ?? 0) + 1;
  console.log(' moderate/minor by rule:', JSON.stringify(byId));
}

if (want('keys')) {
  const browser = await launchChrome();
  const k = { checks: [] };
  const rec = (name, ok, detail = '') => {
    k.checks.push({ name, ok, detail });
    console.log(ok ? '  ok ' : ' FAIL', name, detail);
  };
  for (const [site, vp] of [
    ['customer', 1440],
    ['business', 1440],
    ['customer', 390],
    ['business', 390],
  ]) {
    const ctx = await browser.newContext({ viewport: { width: vp, height: vp === 390 ? 844 : 900 }, isMobile: vp === 390, hasTouch: vp === 390 });
    const page = await ctx.newPage();
    await page.goto(url(site, '/'));
    await page.waitForLoadState('load');
    await sleep(1500);
    const tag = `${site}@${vp}`;
    // 1. the skip link is the first stop and moves focus to main
    await page.keyboard.press('Tab');
    const first = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');
    rec(`${tag}: first Tab stop is "Skip to content"`, /skip to content/i.test(first), first);
    rec(
      `${tag}: skip link is visible when focused`,
      await page.evaluate(() => {
        const r = document.activeElement.getBoundingClientRect();
        return r.top >= 0 && r.bottom > 0 && r.width > 0;
      }),
    );
    await page.keyboard.press('Enter');
    await sleep(300);
    rec(`${tag}: skip link moves focus to main`, await page.evaluate(() => document.activeElement?.id === 'main'));
    // 2. every one of the next Tab stops shows a focus ring
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
    });
    const noRing = [];
    let stops = 0;
    for (let i = 0; i < 45; i++) {
      await page.keyboard.press('Tab');
      const s = await page.evaluate(() => {
        const el = document.activeElement;
        if (!el || el === document.body) return null;
        const cs = getComputedStyle(el);
        const ring = (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) > 0) || (cs.boxShadow !== 'none' && /\d/.test(cs.boxShadow));
        return { ring, label: (el.getAttribute('aria-label') || el.textContent || el.tagName).trim().slice(0, 40), tag: el.tagName };
      });
      if (!s) continue;
      stops++;
      if (!s.ring) noRing.push(`${s.tag} "${s.label}"`);
    }
    rec(`${tag}: ${stops} Tab stops all show a focus ring`, noRing.length === 0, noRing.slice(0, 4).join('; '));
    // 3. mobile menu: opens, focus inside, Tab trapped, Escape closes and returns focus
    if (vp === 390) {
      await page.evaluate(() => window.scrollTo(0, 0));
      const btn = page.locator('.header-menu-btn');
      await btn.focus();
      await page.keyboard.press('Enter');
      await sleep(300);
      rec(`${tag}: menu opens with Enter`, (await btn.getAttribute('aria-expanded')) === 'true');
      rec(`${tag}: focus moves into the menu`, await page.evaluate(() => !!document.activeElement?.closest('.header-menu')));
      let escaped = false;
      for (let i = 0; i < 14; i++) {
        await page.keyboard.press('Tab');
        if (!(await page.evaluate(() => !!document.activeElement?.closest('header')))) escaped = true;
      }
      rec(`${tag}: Tab never leaves the open menu`, !escaped);
      await page.keyboard.press('Escape');
      await sleep(250);
      rec(`${tag}: Escape closes the menu`, (await btn.getAttribute('aria-expanded')) === 'false');
      rec(`${tag}: focus returns to the menu button`, await page.evaluate(() => document.activeElement?.classList.contains('header-menu-btn')));
    }
    // 4. tabs are operable with the arrow keys
    const tablists = await page.locator('[role="tablist"]').count();
    for (let t = 0; t < tablists; t++) {
      const tl = page.locator('[role="tablist"]').nth(t);
      await tl.scrollIntoViewIfNeeded();
      const tabs = tl.locator('[role="tab"]');
      const n = await tabs.count();
      await tabs.nth(0).focus();
      const before = await tl.locator('[aria-selected="true"]').first().evaluate((e) => e.textContent);
      await page.keyboard.press('ArrowRight');
      await sleep(400);
      const after = await tl.locator('[aria-selected="true"]').first().evaluate((e) => e.textContent);
      rec(`${tag}: tablist #${t + 1} (${n} tabs) ArrowRight changes the selected tab`, before !== after, `${before} -> ${after}`);
      const controls = await tl.locator('[aria-selected="true"]').first().getAttribute('aria-controls');
      rec(`${tag}: tablist #${t + 1} selected tab controls an existing panel`, !!controls && (await page.locator(`[id="${controls}"]`).count()) > 0);
    }
    await ctx.close();
  }
  await browser.close();
  await writeFile(join(out, 'keyboard.json'), JSON.stringify(k, null, 2));
}

if (want('browsers')) {
  const targets = [
    ['chromium', () => launchChrome(), { width: 1440, height: 900 }, {}],
    ['chromium', () => launchChrome(), { width: 390, height: 844 }, { isMobile: true, hasTouch: true }],
    ['webkit', () => webkit.launch({ executablePath: webkitExe }), { width: 1440, height: 900 }, {}],
    ['webkit', () => webkit.launch({ executablePath: webkitExe }), { width: 390, height: 844 }, { isMobile: true, hasTouch: true }],
    ['firefox', () => firefox.launch({ executablePath: firefoxExe }), { width: 1440, height: 900 }, {}],
    ['firefox', () => firefox.launch({ executablePath: firefoxExe }), { width: 390, height: 844 }, {}],
    ['android-chrome (Pixel 7)', () => launchChrome(), null, { ...devices['Pixel 7'] }],
  ];
  const checkPages = [
    ['customer', '/'],
    ['business', '/'],
    ['customer', '/discover/restaurants/'],
    ['customer', '/lane-vibes/'],
    ['business', '/pricing/'],
    ['business', '/heylane-chat/'],
    ['business', '/industries/restaurants/'],
  ];
  const res = [];
  for (const [name, launch, size, opts] of targets) {
    let browser;
    try {
      browser = await launch();
      // An installed build of a different Playwright revision launches but fails on the first page: treat as unavailable
      await (await browser.newPage()).close();
    } catch (e) {
      console.log(`${name}: not available (${String(e.message).split('\n')[0]})`);
      res.push({ browser: name, error: String(e.message).split('\n')[0] });
      continue;
    }
    for (const [site, path] of checkPages) {
      const ctx = await browser.newContext({ ...(size ? { viewport: size } : {}), ...opts });
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 120)));
      page.on('console', (m) => m.type() === 'error' && errors.push(m.text().slice(0, 120)));
      const vpw = page.viewportSize()?.width ?? 0;
      try {
        await page.goto(url(site, path), { waitUntil: 'load' });
        await sleep(1500);
        const h = await page.evaluate(() => document.documentElement.scrollHeight);
        for (let y = 0; y < h; y += 600) {
          await page.evaluate((v) => window.scrollTo(0, v), y);
          await sleep(30);
        }
        const m = await page.evaluate(() => ({
          overflowX: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          has3d: document.documentElement.classList.contains('has-3d'),
          canvas: !!document.querySelector('canvas'),
          h1: document.querySelectorAll('h1').length,
          blank: document.body.innerText.trim().length < 100,
        }));
        await page.evaluate(() => window.scrollTo(0, 0));
        await sleep(500);
        const tag = `${name.split(' ')[0]}-${vpw}-${site}${path.replace(/\W+/g, '_')}`;
        await page.screenshot({ path: join(out, 'shots', `${tag}.png`), fullPage: false });
        res.push({ browser: name, vp: vpw, page: `${site}${path}`, ...m, errors: errors.slice(0, 3) });
      } catch (e) {
        res.push({ browser: name, vp: vpw, page: `${site}${path}`, error: String(e.message).split('\n')[0] });
      }
      await ctx.close();
    }
    await browser.close();
  }
  await writeFile(join(out, 'browsers.json'), JSON.stringify(res, null, 2));
  for (const r of res) console.log(r.browser, r.vp ?? '', r.page ?? '', r.error ?? `overflow:${r.overflowX} 3d:${r.has3d} h1:${r.h1} blank:${r.blank} err:${r.errors?.length}`, r.errors?.[0] ?? '');
}

if (want('inp')) {
  // Tap latency (Event Timing, the same API INP uses) and long tasks, at 4x CPU, on both homes at 390.
  const browser = await launchChrome();
  const rows = [];
  for (const site of ['customer', 'business']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await page.addInitScript(() => {
      window.__ev = [];
      window.__lt = [];
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__ev.push(Math.round(e.duration)))).observe({ type: 'event', durationThreshold: 16, buffered: true });
      new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__lt.push(Math.round(e.duration)))).observe({ type: 'longtask', buffered: true });
    });
    await page.goto(url(site, '/'));
    await page.waitForLoadState('load');
    await sleep(2500);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await page.evaluate(() => {
      window.__ev = [];
      window.__lt = [];
    });
    const taps = [];
    const perTap = [];
    // menu button
    await page.locator('.header-menu-btn').tap();
    await sleep(500);
    await page.locator('.header-menu-btn').tap();
    await sleep(500);
    taps.push('menu x2');
    // tabs (business industry tabs), tour/step buttons, disclosure buttons
    for (const sel of ['[role="tab"]', '.tour-step-btn', 'button[aria-expanded]:not(.header-menu-btn)']) {
      const n = Math.min(await page.locator(sel).count(), 6);
      for (let i = 0; i < n; i++) {
        const el = page.locator(sel).nth(i);
        try {
          await el.scrollIntoViewIfNeeded({ timeout: 2000 });
          await sleep(1500);
          await page.evaluate(() => (window.__ev = []));
          await el.tap({ timeout: 2000 });
          await sleep(450);
          perTap.push(`${sel}[${i}]=${Math.max(0, ...(await page.evaluate(() => window.__ev)))}ms`);
        } catch {}
      }
      if (n) taps.push(`${sel} x${n}`);
    }
    // scroll the page top to bottom, to catch long tasks while pinned sections and demos run
    await page.evaluate(async () => {
      const h = document.documentElement.scrollHeight;
      for (let y = 0; y < h; y += 300) {
        window.scrollTo(0, y);
        await new Promise((r) => setTimeout(r, 40));
      }
    });
    await sleep(500);
    const r = await page.evaluate(() => ({ events: window.__ev, longTasks: window.__lt }));
    rows.push({ site, taps, perTap, maxEventMs: Math.max(0, ...r.events), p75EventMs: [...r.events].sort((a, b) => a - b)[Math.floor(r.events.length * 0.75)] ?? 0, events: r.events.length, longTasksOver50: r.longTasks.filter((t) => t > 50).length, longestTaskMs: Math.max(0, ...r.longTasks) });
    await ctx.close();
  }
  await browser.close();
  await writeFile(join(out, 'inp.json'), JSON.stringify(rows, null, 2));
  for (const r of rows) console.log(r.site, r.perTap.join(' '));
  console.table(rows.map((r) => ({ site: r.site, maxEventMs: r.maxEventMs, p75EventMs: r.p75EventMs, events: r.events, longTasksOver50: r.longTasksOver50, longestTaskMs: r.longestTaskMs })));
}

if (want('engines')) {
  // Customer home in Firefox, WebKit and WebKit as iPhone 14: pinned phone story, hero (canvas or flat logo), sticky header, smooth wheel.
  await mkdir(join(out, '../phase-4c/engines'), { recursive: true });
  const shotDir = join(out, '../phase-4c/engines');
  const targets = [
    ['firefox-1440', () => firefox.launch({ executablePath: firefoxExe }), { viewport: { width: 1440, height: 900 } }],
    ['firefox-390', () => firefox.launch({ executablePath: firefoxExe }), { viewport: { width: 390, height: 844 } }],
    ['webkit-1440', () => webkit.launch({ executablePath: webkitExe }), { viewport: { width: 1440, height: 900 } }],
    ['webkit-iphone14', () => webkit.launch({ executablePath: webkitExe }), { ...devices['iPhone 14'] }],
  ];
  const rows = [];
  for (const [name, launch, opts] of targets) {
    const browser = await launch();
    const ctx = await browser.newContext(opts);
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e.message).slice(0, 100)));
    await page.goto(url('customer', '/'), { waitUntil: 'load' });
    await sleep(2500);
    const r = { name, errors };
    await page.screenshot({ path: join(shotDir, `${name}-hero.png`) });
    r.heroCanvas = await page.evaluate(() => !!document.querySelector('canvas'));
    r.overflowX = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    // pinned story: sample the phone's position and the active step through the pin
    const top = await page.evaluate(() => document.querySelector('#how').getBoundingClientRect().top + window.scrollY);
    const pinned = await page.evaluate(() => document.querySelector('#how').classList.contains('is-pinned'));
    const samples = [];
    for (const f of [0.15, 0.4, 0.65, 0.9]) {
      const vh = await page.evaluate(() => window.innerHeight);
      await page.evaluate((y) => window.scrollTo(0, y), top + f * vh * 3);
      await sleep(900);
      samples.push(await page.evaluate(() => {
        const ph = document.querySelector('.how-phone')?.getBoundingClientRect();
        const act = [...document.querySelectorAll('.how-step')].findIndex((e) => e.classList.contains('is-active'));
        return { phoneTop: ph ? Math.round(ph.top) : null, active: act };
      }));
      await page.screenshot({ path: join(shotDir, `${name}-how-${Math.round(f * 100)}.png`) });
    }
    r.pinned = pinned;
    r.storySamples = samples;
    r.phoneHeldStill = new Set(samples.map((x) => x.phoneTop)).size <= 2;
    r.stepsAdvance = new Set(samples.map((x) => x.active)).size > 1;
    // sticky header while scrolled
    await page.evaluate(() => window.scrollTo(0, 3000));
    await sleep(600);
    r.headerTop = await page.evaluate(() => Math.round(document.querySelector('header').getBoundingClientRect().top));
    // smooth wheel (desktop pointer only): intermediate scroll positions mean Lenis is easing it
    if (!opts.isMobile && name.endsWith('1440')) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(600);
      await page.mouse.move(700, 450);
      await page.mouse.wheel(0, 500);
      const ys = [];
      for (let i = 0; i < 12; i++) {
        ys.push(await page.evaluate(() => Math.round(window.scrollY)));
        await sleep(60);
      }
      r.wheelSamples = ys;
      r.smoothWheel = ys.some((y) => y > 0 && y < ys[ys.length - 1]);
    }
    rows.push(r);
    console.log(JSON.stringify(r));
    await ctx.close();
    await browser.close();
  }
  await writeFile(join(out, '../phase-4c/engines.json'), JSON.stringify(rows, null, 2));
}

servers.forEach((s) => s.close());
