#!/usr/bin/env node
// Phase 1 QA: section screenshots at 390 and 1440, the pin-flight recordings, a reduced-motion
// pass, a 360px overflow check and a frame-time sample. Dev-only (playwright-core + installed Chrome).
//
//   pnpm qa:phase1 [baseUrl]        default http://localhost:4174
//   Build first with NEXT_PUBLIC_QA=1 NEXT_DIST_DIR=.next-qa pnpm build and serve .next-qa
//   (.claude/launch.json → static-qa). QA builds expose __lenis and ScrollTrigger on window.
//
// Output: reference/qa/phase-1/

import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reference/qa/phase-1');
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

async function open(browser, kind, extra = {}) {
  const ctx = await browser.newContext({ ...viewports[kind], ...extra });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(`[${kind}] pageerror`, e.message));
  page.on('console', (m) => m.type() === 'error' && console.error(`[${kind}] console`, m.text()));
  await page.goto(base + '/', { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  return { ctx, page };
}

/** Scroll instantly through Lenis when present (desktop), natively otherwise */
async function scrollTo(page, y) {
  await page.evaluate((y) => {
    const l = window.__lenis;
    if (l) l.scrollTo(y, { immediate: true, force: true });
    else window.scrollTo(0, y);
  }, y);
}

async function wait3d(page) {
  await page.waitForFunction(() => document.documentElement.classList.contains('has-3d'), null, { timeout: 30000 }).catch(() => {
    console.warn('  3D did not report ready');
  });
}

async function geometry(page) {
  return page.evaluate(() => {
    const top = (sel) => {
      const el = document.querySelector(sel);
      return el ? el.getBoundingClientRect().top + window.scrollY : null;
    };
    const st = window.ScrollTrigger?.getById?.('how-pin');
    return {
      vh: window.innerHeight,
      hero: top('#hero'),
      manifesto: top('[aria-label="Why HeyLane"]'),
      pinStart: st?.start ?? null,
      pinEnd: st?.end ?? null,
      places: top('#places'),
      vibes: top('#vibes'),
      passes: top('#passes'),
      rides: top('#rides'),
      local: top('#local-h') ? top('#local-h') - 160 : null,
      early: top('#early'),
      footer: top('footer'),
      max: document.documentElement.scrollHeight - window.innerHeight,
    };
  });
}

async function shots(browser, kind) {
  const { ctx, page } = await open(browser, kind);
  await wait3d(page);
  await sleep(1500);
  const g = await geometry(page);
  const w = viewports[kind].viewport.width;
  const list = [
    ['01-hero', 0],
    ['02-manifesto', g.manifesto - g.vh * 0.1],
    ['03-how-1-map', g.pinStart],
    ['03-how-2-place', g.pinStart + (g.pinEnd - g.pinStart) * 0.5],
    ['03-how-3-pass', g.pinEnd],
    ['04-places', g.places],
    ['05-vibes', g.vibes + g.vh * 0.08],
    ['06-passes', g.passes + g.vh * 0.04],
    ['07-rides', g.rides + g.vh * 0.08],
    ['08-local', g.local],
    ['09-early', g.early],
    ['10-footer', g.max],
  ];
  for (const [name, y] of list) {
    if (y == null) continue;
    // Approach from above so time-based moments (landing, activation) play as a visitor sees them
    await scrollTo(page, Math.max(0, y - 400));
    await sleep(500);
    await scrollTo(page, y);
    await sleep(name.startsWith('03-how-3') ? 2600 : 1600);
    await page.screenshot({ path: join(out, `${name}-${w}.png`) });
    console.log(`  ✓ ${name}-${w}.png`);
  }
  await ctx.close();
  return g;
}

/**
 * 15 s of continuous scrolling from the top through the landing and the first screen change.
 * Frames come from the CDP screencast (no ffmpeg download needed) and are assembled into an
 * animated WebP by scripts/frames-to-webp.py (Pillow).
 */
async function record(browser, kind) {
  const dir = join(out, `.frames-${kind}`);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });
  const { ctx, page } = await open(browser, kind);
  await wait3d(page);
  await sleep(1800);
  const g = await geometry(page);
  const to = g.pinStart + (g.pinEnd - g.pinStart) * 0.55;

  const cdp = await ctx.newCDPSession(page);
  const frames = [];
  cdp.on('Page.screencastFrame', async (f) => {
    frames.push({ data: f.data, t: f.metadata.timestamp });
    await cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  const size = viewports[kind].viewport;
  await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 82, maxWidth: size.width, maxHeight: size.height, everyNthFrame: 1 });

  // Ease-in-out scroll over 8.5 s, hold for the landing, then on to screen 2
  await page.evaluate(
    async ({ to, landAt }) => {
      const l = window.__lenis;
      const set = (y) => (l ? l.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y));
      const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
      const run = (from, target, ms) =>
        new Promise((done) => {
          const t0 = performance.now();
          const step = (now) => {
            const t = Math.min(1, (now - t0) / ms);
            set(from + (target - from) * ease(t));
            if (t < 1) requestAnimationFrame(step);
            else done();
          };
          requestAnimationFrame(step);
        });
      await new Promise((r) => setTimeout(r, 600));
      await run(0, landAt, 8500);
      await new Promise((r) => setTimeout(r, 2200));
      await run(landAt, to, 2600);
      await new Promise((r) => setTimeout(r, 1200));
    },
    { to, landAt: g.pinStart + 2 },
  );
  await cdp.send('Page.stopScreencast');
  await ctx.close();

  const lines = [];
  for (let i = 0; i < frames.length; i++) {
    const name = `${String(i).padStart(5, '0')}.jpg`;
    await writeFile(join(dir, name), Buffer.from(frames[i].data, 'base64'));
    lines.push(`${name} ${frames[i].t}`);
  }
  await writeFile(join(dir, 'frames.txt'), lines.join('\n'));
  const target = join(out, `pin-flight-${kind}.webp`);
  const { execFileSync } = await import('node:child_process');
  execFileSync('python', [join(root, 'scripts/frames-to-webp.py'), dir, target], { stdio: 'inherit' });
  await rm(dir, { recursive: true, force: true });
  const secs = frames.length ? (frames[frames.length - 1].t - frames[0].t).toFixed(1) : 0;
  console.log(`  ✓ pin-flight-${kind}.webp (${frames.length} frames, ${secs}s)`);
}

/**
 * Landing proof (phase-1 review, item 4): scroll like a visitor from a screen above into the pinned
 * section, then capture 0.2s, 0.5s and 1.0s after the pin section starts. Impact is at ~0.29s and the
 * label pops in ~150ms later, so 0.2s is mid-drop by design; 0.5s and 1.0s show the pin seated with
 * the label. Also reports the label's box against the phone screen (it must stay 8px inside).
 */
async function landing(browser, kind) {
  const { ctx, page } = await open(browser, kind);
  await wait3d(page);
  await sleep(1500);
  const g = await geometry(page);
  const w = viewports[kind].viewport.width;
  const from = Math.max(0, g.pinStart - g.vh * 1.2);
  await scrollTo(page, from);
  await sleep(1800);
  // 1.4s ease-out approach that ends exactly where the section pins
  const startAt = await page.evaluate(
    async ({ from, to }) => {
      const l = window.__lenis;
      const set = (y) => (l ? l.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y));
      await new Promise((done) => {
        const t0 = performance.now();
        const step = (now) => {
          const t = Math.min(1, (now - t0) / 1400);
          set(from + (to - from) * (1 - Math.pow(1 - t, 3)));
          if (t < 1) requestAnimationFrame(step);
          else done();
        };
        requestAnimationFrame(step);
      });
      return performance.now();
    },
    { from, to: g.pinStart + 2 },
  );
  const result = {};
  for (const at of [0.2, 0.5, 1.0]) {
    await page.evaluate(
      ({ startAt, at }) => new Promise((r) => setTimeout(r, Math.max(0, startAt + at * 1000 - performance.now()))),
      { startAt, at },
    );
    const name = `land-${w}-${at.toFixed(1)}s.png`;
    await page.screenshot({ path: join(out, name) });
    console.log(`  ✓ ${name}`);
  }
  result.label = await page.evaluate(() => {
    const label = document.querySelector('.map-pin-label');
    const screen = document.querySelector('.phone-screen');
    if (!label || !screen) return null;
    const a = label.getBoundingClientRect();
    const b = screen.getBoundingClientRect();
    const s = b.width / 362;
    return {
      opacity: +getComputedStyle(label).opacity,
      insideLeft: +((a.left - b.left) / s).toFixed(1),
      insideRight: +((b.right - a.right) / s).toFixed(1),
      widthDesign: +(a.width / s).toFixed(1),
    };
  });
  console.log(`  label ${w}: ${JSON.stringify(result.label)}`);
  await ctx.close();
  return result;
}

async function overflow360(browser) {
  const ctx = await browser.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  await page.goto(base + '/', { waitUntil: 'load' });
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
          const clipped = el.closest('.overflow-hidden, [class*="overflow-hidden"], .category-floater, canvas, .pin-spacer');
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
  await ctx.close();
  return res;
}

async function reduced(browser, kind) {
  const { ctx, page } = await open(browser, kind, { reducedMotion: 'reduce' });
  await sleep(2500);
  const w = viewports[kind].viewport.width;
  const g = await geometry(page);
  const list = [
    ['hero', 0],
    ['manifesto', g.manifesto],
    ['how', g.manifesto + (g.places - g.manifesto) * 0.55],
  ];
  for (const [name, y] of list) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await sleep(700);
    await page.screenshot({ path: join(out, `reduced-${name}-${w}.png`) });
  }
  const pinned = await page.evaluate(() => document.querySelectorAll('.pin-spacer').length);
  await ctx.close();
  console.log(`  ✓ reduced motion ${w}: pinned sections = ${pinned}`);
  return pinned;
}

/** Frame times while scrolling through the flight, with 4× CPU throttle */
async function frames(browser, kind, throttle) {
  const { ctx, page } = await open(browser, kind);
  await wait3d(page);
  await sleep(1500);
  if (throttle > 1) {
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: throttle });
  }
  const g = await geometry(page);
  const stats = await page.evaluate(async (to) => {
    const l = window.__lenis;
    const set = (y) => (l ? l.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y));
    const times = [];
    let last = performance.now();
    const t0 = last;
    await new Promise((done) => {
      const step = (now) => {
        times.push(now - last);
        last = now;
        const t = Math.min(1, (now - t0) / 6000);
        set(to * t);
        if (t < 1) requestAnimationFrame(step);
        else done();
      };
      requestAnimationFrame(step);
    });
    times.shift();
    times.sort((a, b) => a - b);
    const avg = times.reduce((a, b) => a + b, 0) / times.length;
    const pct = (p) => times[Math.min(times.length - 1, Math.floor(times.length * p))];
    return { frames: times.length, avgMs: +avg.toFixed(2), fps: +(1000 / avg).toFixed(1), p95Ms: +pct(0.95).toFixed(2), over33: times.filter((t) => t > 33.4).length };
  }, g.pinStart + 50);
  await ctx.close();
  return stats;
}

async function main() {
  await mkdir(out, { recursive: true });
  const browser = await launch();
  // QA_ONLY runs update their own keys and keep the rest of the last report
  const report = only ? JSON.parse(await readFile(join(out, 'qa-report.json'), 'utf8').catch(() => '{}')) : {};
  try {
    if (run('shots')) {
      console.log('Screenshots');
      report.geometryDesktop = await shots(browser, 'desktop');
      report.geometryMobile = await shots(browser, 'mobile');
    }
    if (run('video')) {
      console.log('Recordings');
      await record(browser, 'desktop');
      await record(browser, 'mobile');
    }
    if (run('reduced')) {
      console.log('Reduced motion');
      report.reducedPinnedDesktop = await reduced(browser, 'desktop');
      report.reducedPinnedMobile = await reduced(browser, 'mobile');
    }
    if (run('overflow')) {
      console.log('Overflow at 360');
      report.overflow360 = await overflow360(browser);
      console.log('  ', JSON.stringify(report.overflow360));
    }
    if (run('frames')) {
      console.log('Frame times (headless, software WebGL: indicative only)');
      report.framesDesktop = await frames(browser, 'desktop', 1);
      report.framesMobile4x = await frames(browser, 'mobile', 4);
      console.log('  ', JSON.stringify({ desktop: report.framesDesktop, mobile4x: report.framesMobile4x }));
    }
    if (run('landing')) {
      console.log('Landing frames');
      report.landingDesktop = await landing(browser, 'desktop');
      report.landingMobile = await landing(browser, 'mobile');
    }
  } finally {
    await browser.close();
  }
  const leftovers = (await readdir(out)).filter((f) => f.startsWith('.frames-'));
  for (const f of leftovers) await rm(join(out, f), { recursive: true, force: true });
  await writeFile(join(out, 'qa-report.json'), JSON.stringify(report, null, 2));
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
