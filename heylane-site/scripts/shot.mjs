#!/usr/bin/env node
// Dev-only screenshot helper (playwright-core + installed Chrome or Edge).
//   node scripts/shot.mjs <url> <out.png> [--w 1440] [--h 900] [--sel "#id"] [--wait 1500] [--reduced]
//                         [--times 0,2000,4000] [--clip "#id"] [--offset 0] [--mobile] [--eval "js"]
// Pass - as <out.png> to only print the --eval result.
// --sel scrolls the element's top to the viewport top (+offset px); --clip shoots only that element;
// --times takes one shot per delay after arrival (suffix -t<ms>).
import { chromium } from 'playwright-core';

const args = process.argv.slice(2);
const flag = (k, d) => {
  const i = args.indexOf(`--${k}`);
  return i < 0 ? d : args[i + 1];
};
const has = (k) => args.includes(`--${k}`);
const [url, out] = args;
const w = +flag('w', 1440);
const h = +flag('h', 900);
const mobile = has('mobile') || w < 600;

async function launch() {
  const a = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  if (process.env.HEYLANE_BROWSER) return chromium.launch({ executablePath: process.env.HEYLANE_BROWSER, args: a });
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args: a });
    } catch {}
  }
  throw new Error('No Chrome or Edge found');
}

const browser = await launch();
const ctx = await browser.newContext({
  viewport: { width: w, height: h },
  deviceScaleFactor: mobile ? 2 : 1,
  isMobile: mobile,
  hasTouch: mobile,
  reducedMotion: has('reduced') ? 'reduce' : 'no-preference',
});
const page = await ctx.newPage();
page.on('pageerror', (e) => console.error('pageerror', e.message));
page.on('console', (m) => m.type() === 'error' && console.error('console', m.text()));
await page.goto(url, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);
const sel = flag('sel');
if (sel) {
  const y = await page.evaluate(
    ([s, off]) => {
      const el = document.querySelector(s);
      return el ? el.getBoundingClientRect().top + window.scrollY + off : 0;
    },
    [sel, +flag('offset', 0)],
  );
  // Step down so scroll-triggered timelines run in order
  for (let k = 1; k <= 8; k++) {
    await page.evaluate((y) => (window.__lenis ? window.__lenis.scrollTo(y, { immediate: true, force: true }) : window.scrollTo(0, y)), (y * k) / 8);
    await page.waitForTimeout(120);
  }
}
await page.waitForTimeout(+flag('wait', 1500));
const expr = flag('eval');
if (expr) console.log(await page.evaluate(expr));
const times = flag('times');
const clip = flag('clip');
const shoot = async (file) => {
  if (clip) await page.locator(clip).first().screenshot({ path: file });
  else await page.screenshot({ path: file });
};
if (times) {
  let last = 0;
  for (const t of times.split(',').map(Number)) {
    await page.waitForTimeout(t - last);
    last = t;
    await shoot(out.replace(/\.png$/, `-t${t}.png`));
  }
} else if (out !== '-') await shoot(out);
await browser.close();
