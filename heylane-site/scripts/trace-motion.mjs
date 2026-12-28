#!/usr/bin/env node
// Phase 2.6: scroll-performance numbers for both homepages (docs/04-MOTION.md → Motion scale).
// Dev-only: playwright-core + installed Chrome/Edge.
//
//   node scripts/trace-motion.mjs <baseUrl> <label>      e.g. http://localhost:4175 before
//
// For each page at 1440 and 390, at 1× and 4× CPU, it wheels (1440) or touch-scrolls (390) the whole
// page, and records, inside the page: long tasks (PerformanceObserver "longtask", the same events
// DevTools shows as Long Tasks), rAF frame gaps, layout shift (CLS), and event timing for taps
// (INP proxy via the Event Timing API). It also writes a Chrome trace (.json) of the 1440 1× run
// to reference/qa/phase-2.6/traces/<label>-<page>.json.gz for opening in DevTools.
//
// Output: reference/qa/phase-2.6/trace-<label>.json
import { mkdir, writeFile } from 'node:fs/promises';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://localhost:4175';
const label = process.argv[3] ?? 'run';
const out = 'reference/qa/phase-2.6';
await mkdir(`${out}/traces`, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--enable-gpu-rasterization'];
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args });
    } catch {
      // next
    }
  }
  throw new Error('No Chrome or Edge found.');
}
const VIEW = {
  1440: { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const PAGES = { customer: '/', business: '/business/' };
// Controls whose tap latency we want (INP): [page, selector]
const TAPS = {
  business: ['#industries [role="tab"]:nth-of-type(3)', '#builder input[type="radio"]:not(:checked)', '#plans summary, #plans [aria-controls]'],
  customer: [],
};

const PERF_INIT = () => {
  window.__perf = { long: [], frames: [], cls: 0, events: [] };
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.long.push({ d: Math.round(e.duration), t: Math.round(e.startTime) }))).observe({ type: 'longtask', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => !e.hadRecentInput && (window.__perf.cls += e.value))).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => l.getEntries().forEach((e) => window.__perf.events.push({ n: e.name, d: Math.round(e.duration), i: e.interactionId || 0 }))).observe({ type: 'event', durationThreshold: 16, buffered: true });
  window.__frames = (on) => {
    if (!on) return (window.__rec = false);
    window.__rec = true;
    let last = performance.now();
    const f = (t) => {
      window.__perf.frames.push(t - last);
      last = t;
      if (window.__rec) requestAnimationFrame(f);
    };
    requestAnimationFrame(f);
  };
};

const pct = (a, p) => (a.length ? [...a].sort((x, y) => x - y)[Math.min(a.length - 1, Math.floor(a.length * p))] : 0);

async function run(browser, pageKey, width, cpu, withTrace) {
  const ctx = await browser.newContext(VIEW[width]);
  const page = await ctx.newPage();
  await page.addInitScript(PERF_INIT);
  await page.goto(base + PAGES[pageKey], { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(1500);
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const total = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
  await page.evaluate(() => {
    window.__perf.long.length = 0;
    window.__perf.events.length = 0;
    window.__perf.cls = 0;
    window.__frames(true);
  });
  const t0 = Date.now();
  let traceChunks = null;
  if (withTrace) {
    traceChunks = [];
    cdp.on('Tracing.dataCollected', (d) => traceChunks.push(...d.value));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,disabled-by-default-devtools.timeline,v8.execute,blink.user_timing', transferMode: 'ReportEvents' });
  }
  if (width === 1440) {
    await page.mouse.move(700, 450);
    // ~3600 px/s: 120 px every ~33 ms
    for (let y = 0; y < total; y += 120) {
      await page.mouse.wheel(0, 120);
      await sleep(33);
    }
    await sleep(800);
  } else {
    // Touch scrolling through synthetic CDP swipes (native scroll, as on a phone)
    await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    let done = 0;
    while (done < total) {
      await cdp.send('Input.synthesizeScrollGesture', { x: 195, y: 650, yDistance: -1600, speed: 3200, gestureSourceType: 'touch' });
      done += 1600;
      await sleep(80);
    }
    await sleep(600);
  }
  if (withTrace) {
    await new Promise((res) => {
      cdp.once('Tracing.tracingComplete', res);
      cdp.send('Tracing.end');
    });
    await writeFile(`${out}/traces/${label}-${pageKey}.json.gz`, gzipSync(JSON.stringify({ traceEvents: traceChunks })));
  }
  const secs = (Date.now() - t0) / 1000;
  const p = await page.evaluate(() => {
    window.__frames(false);
    return { long: window.__perf.long, frames: window.__perf.frames, cls: window.__perf.cls };
  });
  const frames = p.frames.slice(2);
  const res = {
    seconds: +secs.toFixed(1),
    longTasks: p.long.length,
    longTasksOver100: p.long.filter((l) => l.d > 100).length,
    longestTaskMs: p.long.reduce((m, l) => Math.max(m, l.d), 0),
    totalLongTaskMs: p.long.reduce((s, l) => s + l.d, 0),
    frames: frames.length,
    frameP50: +pct(frames, 0.5).toFixed(1),
    frameP95: +pct(frames, 0.95).toFixed(1),
    framesOver33: frames.filter((f) => f > 33).length,
    framesOver50: frames.filter((f) => f > 50).length,
    cls: +p.cls.toFixed(4),
  };
  // Tap latency (INP proxy), 1× CPU only, at 1440 on the business page and both homepages' first buttons
  if (cpu === 1 && width === 1440) {
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const taps = [];
    for (const sel of TAPS[pageKey]) {
      const el = page.locator(sel).first();
      if (!(await el.count())) continue;
      await el.scrollIntoViewIfNeeded().catch(() => {});
      await sleep(900);
      await page.evaluate(() => (window.__perf.events.length = 0));
      await el.click({ force: true }).catch(() => {});
      await sleep(500);
      const ev = await page.evaluate(() => window.__perf.events.slice());
      taps.push({ sel, worstMs: ev.reduce((m, e) => Math.max(m, e.d), 0) });
    }
    res.tapsAt4xCpu = taps;
  }
  await ctx.close();
  return res;
}

const browser = await launch();
const result = { label, base, when: new Date().toISOString(), runs: {} };
for (const pageKey of Object.keys(PAGES)) {
  for (const width of [1440, 390]) {
    for (const cpu of [1, 4]) {
      const key = `${pageKey}-${width}-cpu${cpu}`;
      result.runs[key] = await run(browser, pageKey, width, cpu, width === 1440 && cpu === 1);
      console.log(key, JSON.stringify(result.runs[key]));
    }
  }
}
await browser.close();
await writeFile(`${out}/trace-${label}.json`, JSON.stringify(result, null, 2));
