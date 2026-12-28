#!/usr/bin/env node
// Phase 2.6 QA (reference/qa/phase-2.6/REVIEW.md → Phase 2.6 deliverables). Dev-only: playwright-core + installed
// Chrome or Edge (HEYLANE_BROWSER to override).
//
//   pnpm qa:phase2.6 [baseUrl]        default http://localhost:4174
//   Build first: NEXT_PUBLIC_QA=1 NEXT_DIST_DIR=.next-qa pnpm build, serve .next-qa
//   (.claude/launch.json → static-qa). Works against `pnpm dev` (port 3000) too.
//
// Output: reference/qa/phase-2.6/
//   posters/<page>-<demo>-<1440|390>.png   every demo's poster frame (reduced motion = poster)
//   reduced/<page>-<section>-<1440|390>.png every new or changed section under reduced motion
//   recordings/<tour>-<1440|390>.webp      each pinned tour and the pin flight, scrolled through
//   checks.json                             section heights at 1440×900, running-demo cap, errors

import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reference/qa/phase-2.6');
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

const VIEW = {
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};

const PAGES = {
  customer: '/',
  business: '/business/',
};

/** Demos: the element to clip for the poster (first displayed match) and its section */
const DEMOS = [
  ['customer', 'how-phone', '#how .how-phone', '#how'],
  ['customer', 'vibes-phone', '#vibes [data-stage]', '#vibes'],
  ['customer', 'chat-phone', '#chat [data-stage]', '#chat'],
  ['customer', 'loop', '[data-loop-stage]', '#passes'],
  ['business', 'hero-billing', '.bhero-demo [data-stage]', '#hero'],
  ['business', 'blue-ocean', '#why [data-bo-grid]', '#why'],
  ['business', 'tour', '#tour [data-stage]', '#tour'],
  ['business', 'industries', '#industries [role="tabpanel"]:not([hidden])', '#industries'],
  ['business', 'return-loop', '#loop [data-stage]', '#loop'],
  ['business', 'chat', '#chat [data-stage]', '#chat'],
  ['business', 'plans', '#plans', '#plans'],
];

// [name, page, ScrollTrigger id ('flight' = the hero → pinned-section pin flight)]
const TOURS = [
  ['customer-how', 'customer', 'how-pin'],
  ['customer-pin-flight', 'customer', 'flight'],
  ['business-tour', 'business', 'tour-pin'],
  ['business-return-loop', 'business', 'loop-pin'],
];

const errors = [];

async function open(browser, width, path, extra = {}) {
  const ctx = await browser.newContext({ ...VIEW[width], ...extra });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`[${path} ${width}] pageerror ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && errors.push(`[${path} ${width}] console ${m.text()}`));
  await page.goto(base + path, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(600);
  return { ctx, page };
}

async function scrollTo(page, y) {
  await page.evaluate((y) => {
    const l = window.__lenis;
    if (l) l.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, y);
}

/** Scroll in steps so scroll-driven timelines run in order, ending with `sel`'s top at the viewport top */
async function scrollToSection(page, sel, offset = 0) {
  const y = await page.evaluate(
    ([s, off]) => {
      const el = [...document.querySelectorAll(s)].find((e) => e.getClientRects().length > 0);
      if (!el) return null;
      // A pinned section's spacer holds its scroll start
      const spacer = el.closest('.pin-spacer') ?? el;
      return spacer.getBoundingClientRect().top + window.scrollY + off;
    },
    [sel, offset],
  );
  if (y == null) return false;
  const now = await page.evaluate(() => window.scrollY);
  for (let k = 1; k <= 10; k++) {
    await scrollTo(page, now + ((y - now) * k) / 10);
    await sleep(60);
  }
  await sleep(500);
  return true;
}

async function posters(browser) {
  await mkdir(join(out, 'posters'), { recursive: true });
  await mkdir(join(out, 'reduced'), { recursive: true });
  for (const width of [1440, 390]) {
    for (const [pageKey, path] of Object.entries(PAGES)) {
      const { ctx, page } = await open(browser, width, path, { reducedMotion: 'reduce' });
      for (const [p, name, clip, section] of DEMOS) {
        if (p !== pageKey) continue;
        const ok = await scrollToSection(page, section);
        if (!ok) {
          errors.push(`missing section ${section} on ${path}`);
          continue;
        }
        await page.screenshot({ path: join(out, 'reduced', `${p}-${name}-${width}.png`) });
        const el = page.locator(clip).filter({ visible: true }).first();
        await el.scrollIntoViewIfNeeded().catch(() => {});
        await sleep(300);
        await el.screenshot({ path: join(out, 'posters', `${p}-${name}-${width}.png`) }).catch((e) => errors.push(`poster ${name} ${width}: ${e.message}`));
      }
      await ctx.close();
    }
  }
}

/**
 * Each pinned tour and the pin flight at 1440 and 390, scrolled through step by step (snapping
 * settles each step; the flight is one continuous scroll). Frames come from the CDP screencast (no
 * ffmpeg download) and become an animated WebP via scripts/frames-to-webp.py (Pillow), as in phase 1.
 */
async function recordings(browser) {
  const dir = join(out, 'recordings');
  await mkdir(dir, { recursive: true });
  const { execFileSync } = await import('node:child_process');
  for (const width of [1440, 390]) {
    for (const [name, pageKey, id] of TOURS) {
      const { ctx, page } = await open(browser, width, PAGES[pageKey]);
      const range = await page.evaluate((id) => {
        const how = window.ScrollTrigger?.getById('how-pin');
        if (id === 'flight') return how ? { start: 0, end: how.start } : null;
        const st = window.ScrollTrigger?.getById(id);
        return st ? { start: st.start, end: st.end } : null;
      }, id);
      if (!range) {
        errors.push(`recording ${name}: no ScrollTrigger "${id}" (build with NEXT_PUBLIC_QA=1)`);
        await ctx.close();
        continue;
      }
      await scrollTo(page, id === 'flight' ? 0 : Math.max(0, range.start - 400));
      await sleep(1200);
      const frameDir = join(dir, `.frames-${name}-${width}`);
      await rm(frameDir, { recursive: true, force: true });
      await mkdir(frameDir, { recursive: true });
      const cdp = await ctx.newCDPSession(page);
      const frames = [];
      cdp.on('Page.screencastFrame', async (f) => {
        frames.push({ data: f.data, t: f.metadata.timestamp });
        await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
      });
      const size = width === 1440 ? { maxWidth: 1440, maxHeight: 900 } : { maxWidth: 390, maxHeight: 844 };
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 80, ...size, everyNthFrame: 1 });
      await page.evaluate(
        async ({ start, end, steps, flight }) => {
          const l = window.__lenis;
          const set = (y) => (l ? l.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y));
          const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
          const run = (from, to, ms) =>
            new Promise((done) => {
              const t0 = performance.now();
              const tick = (now) => {
                const t = Math.min(1, (now - t0) / ms);
                set(from + (to - from) * ease(t));
                if (t < 1) requestAnimationFrame(tick);
                else done();
              };
              requestAnimationFrame(tick);
            });
          const wait = (ms) => new Promise((r) => setTimeout(r, ms));
          if (flight) {
            // One continuous scroll from the hero to the pinned section, then a hold on the landing
            await wait(800);
            await run(0, end, 8000);
            await wait(2500);
            return;
          }
          await run(window.scrollY, start, 1000);
          const hold = (13000 - 900 * steps) / (steps + 1);
          await wait(hold);
          for (let k = 1; k <= steps; k++) {
            await run(window.scrollY, start + ((end - start) * k) / steps, 900);
            await wait(hold);
          }
          await wait(1000);
        },
        { ...range, flight: id === 'flight', steps: { 'how-pin': 2, 'tour-pin': 5, 'loop-pin': 3 }[id] ?? 4 },
      );
      await cdp.send('Page.stopScreencast');
      await ctx.close();
      const lines = [];
      for (let i = 0; i < frames.length; i++) {
        const f = `${String(i).padStart(5, '0')}.jpg`;
        await writeFile(join(frameDir, f), Buffer.from(frames[i].data, 'base64'));
        lines.push(`${f} ${frames[i].t}`);
      }
      await writeFile(join(frameDir, 'frames.txt'), lines.join('\n'));
      execFileSync('python', [join(root, 'scripts/frames-to-webp.py'), frameDir, join(dir, `${name}-${width}.webp`)], { stdio: 'inherit' });
      await rm(frameDir, { recursive: true, force: true });
      const secs = frames.length ? (frames[frames.length - 1].t - frames[0].t).toFixed(1) : 0;
      console.log(`  recorded ${name}-${width}.webp (${frames.length} frames, ${secs}s)`);
    }
  }
}

async function checks(browser) {
  const result = { sectionHeights: {}, tooTall: [], maxRunning: {}, horizontalOverflow: {} };
  for (const [pageKey, path] of Object.entries(PAGES)) {
    const { ctx, page } = await open(browser, 1440, path);
    // Section box heights (pinned sections: the section itself, not its scroll distance)
    const heights = await page.evaluate(() =>
      [...document.querySelectorAll('main > section, main > .pin-spacer > section')].map((s) => ({
        id: s.id || s.getAttribute('aria-label') || s.getAttribute('aria-labelledby'),
        h: Math.round(s.getBoundingClientRect().height),
        pinned: !!s.closest('.pin-spacer'),
      })),
    );
    result.sectionHeights[pageKey] = heights;
    for (const s of heights) if (s.h > 1800) result.tooTall.push(`${pageKey} ${s.id} ${s.h}px`);
    // Running stages, sampled down the page
    const total = await page.evaluate(() => document.documentElement.scrollHeight);
    let max = 0;
    for (let y = 0; y < total; y += 450) {
      await scrollTo(page, y);
      await sleep(250);
      max = Math.max(max, await page.evaluate(() => document.querySelectorAll('[data-stage][data-running]').length));
    }
    result.maxRunning[pageKey] = max;
    await ctx.close();
    for (const width of [390]) {
      const m = await open(browser, width, path);
      result.horizontalOverflow[`${pageKey}-${width}`] = await m.page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      await m.ctx.close();
    }
  }
  return result;
}

const browser = await launch();
await mkdir(out, { recursive: true });
let result = {};
if (run('posters')) await posters(browser);
if (run('recordings')) await recordings(browser);
if (run('checks')) result = await checks(browser);
await browser.close();
result.errors = errors;
await writeFile(join(out, 'checks.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ tooTall: result.tooTall, maxRunning: result.maxRunning, horizontalOverflow: result.horizontalOverflow, errors: errors.slice(0, 20) }, null, 2));
