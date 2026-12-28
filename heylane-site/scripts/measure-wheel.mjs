#!/usr/bin/env node
// Phase 2.6: compares Lenis settings by measurement (docs/04-MOTION.md → Motion scale).
// Needs a build with NEXT_PUBLIC_QA=1 (the page reads ?lenis=lerp only then).
//   node scripts/measure-wheel.mjs [baseUrl]      default http://localhost:4174
// For each setting, at the display's own refresh rate (a 60Hz cap is not emulated; see below), it sends one 500px wheel
// notch and a stream of 120px notches and samples scrollY every frame:
//   firstMove  ms from the wheel event to the first scroll movement
//   t50/t90/t99  ms to cover 50%, 90% and 99% of the notch
//   streamLag  px the page is behind the wheel's total, 100ms after the last notch
// Output: reference/qa/phase-2.6/wheel.json
import { writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const base = process.argv[2] ?? 'http://localhost:4174';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args });
    } catch {
      // next
    }
  }
  throw new Error('No Chrome or Edge found.');
}

async function measure(browser, query, hz) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  // 60Hz emulation: requestAnimationFrame callbacks run at most every 16.7ms (the compositor still
  // runs at the display's rate; scroll position is driven from JS, so this is what the page sees)
  if (hz) {
    await page.addInitScript((hz) => {
      const raw = window.requestAnimationFrame.bind(window);
      const gap = 1000 / hz - 1;
      let last = -1e9;
      window.requestAnimationFrame = (cb) =>
        raw(function again(t) {
          if (t - last < gap) return void raw(again);
          last = t;
          cb(t);
        });
    }, hz);
  }
  await page.goto(`${base}/business/${query}`, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(2000);
  await page.mouse.move(700, 450);
  const rate = await page.evaluate(
    () =>
      new Promise((res) => {
        const t = [];
        const f = (n) => {
          t.push(n);
          if (t.length < 40) requestAnimationFrame(f);
          else res(Math.round(1000 / ((t[39] - t[9]) / 30)));
        };
        requestAnimationFrame(f);
      }),
  );
  const sample = (ms) =>
    page.evaluate(
      (ms) =>
        new Promise((res) => {
          const y0 = window.scrollY;
          const t0 = performance.now();
          const s = [];
          const f = () => {
            s.push([performance.now() - t0, window.scrollY - y0]);
            if (performance.now() - t0 < ms) requestAnimationFrame(f);
            else res(s);
          };
          requestAnimationFrame(f);
        }),
      ms,
    );
  // One notch
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(600);
  const run = sample(2200);
  await sleep(50);
  await page.mouse.wheel(0, 500);
  const tr = await run;
  const final = tr[tr.length - 1][1];
  const at = (f) => Math.round((tr.find(([, y]) => y >= final * f) ?? [NaN])[0] - 50);
  const first = Math.round((tr.find(([, y]) => y > 0.5) ?? [NaN])[0] - 50);
  // A stream: 120px every 33ms for 1.5s, then rest
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(800);
  const run2 = sample(5000);
  const tStart = Date.now();
  await sleep(50);
  let sent = 0;
  for (let i = 0; i < 30; i++) {
    await page.mouse.wheel(0, 120);
    sent += 120;
    await sleep(33);
  }
  const lastWheelMs = Date.now() - tStart;
  const tr2 = await run2;
  const end = tr2[tr2.length - 1][1];
  const lagAt100 = (() => {
    const s = tr2.find(([t]) => t >= lastWheelMs + 100);
    return Math.round(sent - (s ? s[1] : end));
  })();
  await ctx.close();
  return { refreshHz: rate, firstMoveMs: first, t50: at(0.5), t90: at(0.9), t99: at(0.99), notchFinal: Math.round(final), streamSentPx: sent, streamLagAt100msPx: lagAt100 };
}

const result = {};
const browser = await launch();
// Lenis 1.3 integrates both `lerp` and `duration` against elapsed time (damp(…, deltaTime)), so neither
// depends on the refresh rate; the 60Hz run was dropped (a rAF cap crashed the page, and this display is 144Hz).
for (const [name, hz] of [['native', 0]]) {
  result[name] = {
    'lerp 0.1 (before)': await measure(browser, '?lenis=lerp', hz),
    'duration 1.0 + easeOutExpo (after)': await measure(browser, '', hz),
  };
}
await browser.close();
await writeFile('reference/qa/phase-2.6/wheel.json', JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
