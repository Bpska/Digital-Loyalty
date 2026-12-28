#!/usr/bin/env node
// Phase 2.6: measure (never copy) how tasteskill.dev feels. Timings only: scroll behaviour,
// transition durations and easings from computed styles and getAnimations(), pointer response.
// Output: reference/qa/phase-2.6/study.json. Run: node scripts/study-motion.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const out = 'reference/qa/phase-2.6';
await mkdir(out, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let browser;
for (const channel of ['chrome', 'msedge']) {
  try {
    browser = await chromium.launch({ channel });
    break;
  } catch {
    // next
  }
}
const VIEW = {
  1440: { viewport: { width: 1440, height: 900 } },
  390: { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
};
const result = {};
for (const w of [1440, 390]) {
  const ctx = await browser.newContext(VIEW[w]);
  const page = await ctx.newPage();
  await page.goto('https://www.tasteskill.dev/', { waitUntil: 'load' });
  await sleep(2500);
  const r = {};
  r.env = await page.evaluate(() => ({
    htmlClass: document.documentElement.className,
    scrollBehavior: getComputedStyle(document.documentElement).scrollBehavior,
    lenisClass: document.documentElement.classList.contains('lenis'),
    lenisGlobal: !!window.lenis,
    gsapGlobal: !!window.gsap,
    scripts: [...document.scripts].map((s) => s.src.split('/').pop()).filter(Boolean).slice(0, 8),
    height: document.documentElement.scrollHeight,
  }));

  if (w === 1440) {
    // Wheel response: one 500px notch, sampled every frame
    await page.mouse.move(700, 450);
    await page.evaluate(() => window.scrollTo(0, 0));
    await sleep(800);
    await page.evaluate(() => {
      window.__tr = [];
      const y0 = window.scrollY;
      const t0 = performance.now();
      const tick = () => {
        window.__tr.push([Math.round(performance.now() - t0), Math.round(window.scrollY - y0)]);
        if (performance.now() - t0 < 2200) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    await page.mouse.wheel(0, 500);
    await sleep(2300);
    const tr = await page.evaluate(() => window.__tr);
    const final = tr[tr.length - 1][1];
    const at = (f) => (tr.find(([, y]) => y >= final * f) ?? [null])[0];
    r.wheel = { delta: 500, final, firstMoveMs: tr.find(([, y]) => y > 0)?.[0] ?? null, t50: at(0.5), t90: at(0.9), t99: at(0.99), frames: tr.length };
  }

  r.transitions = await page.evaluate(() => {
    const seen = new Map();
    for (const el of document.querySelectorAll('a, button, [role=tab], summary, li, div, span, img, section')) {
      const cs = getComputedStyle(el);
      if (!cs.transitionDuration || parseFloat(cs.transitionDuration) === 0) continue;
      const key = `${cs.transitionProperty} | ${cs.transitionDuration} | ${cs.transitionTimingFunction} | delay ${cs.transitionDelay}`;
      const e = seen.get(key) ?? { n: 0, tag: el.tagName.toLowerCase() };
      e.n++;
      seen.set(key, e);
    }
    return [...seen.entries()].map(([key, v]) => ({ key, ...v })).sort((a, b) => b.n - a.n).slice(0, 30);
  });

  if (w === 1440) {
    const targets = await page.evaluate(() =>
      [...document.querySelectorAll('a, button, [role=tab], summary')]
        .filter((e) => {
          const b = e.getBoundingClientRect();
          return b.width > 20 && b.height > 14 && b.top >= 0 && b.bottom < innerHeight;
        })
        .slice(0, 14)
        .map((e) => {
          const b = e.getBoundingClientRect();
          return { x: b.x + b.width / 2, y: b.y + b.height / 2, label: (e.textContent || e.tagName).trim().slice(0, 24), tag: e.tagName.toLowerCase() };
        }),
    );
    r.hover = [];
    for (const t of targets) {
      await page.mouse.move(2, 2);
      await sleep(400);
      await page.mouse.move(t.x, t.y);
      await sleep(25);
      const anims = await page.evaluate(() =>
        document.getAnimations().filter((a) => a.effect?.target?.closest?.(':hover')).map((a) => ({ prop: a.transitionProperty ?? a.animationName, dur: a.effect.getTiming().duration, ease: a.effect.getTiming().easing })),
      );
      await page.mouse.down();
      await sleep(30);
      const press = await page.evaluate(() => {
        const e = [...document.querySelectorAll(':active')].pop();
        if (!e) return null;
        const cs = getComputedStyle(e);
        return { tag: e.tagName.toLowerCase(), transform: cs.transform, dur: cs.transitionDuration, ease: cs.transitionTimingFunction };
      });
      // Release off the target so we never navigate
      await page.mouse.move(2, 2);
      await page.mouse.up();
      r.hover.push({ ...t, anims, press });
    }
  }

  // Scroll-driven reveals: animations that start while scrolling
  const tally = new Map();
  const H = w === 1440 ? 900 : 844;
  for (let y = 0; y < Math.min(r.env.height, H * 9); y += H * 0.5) {
    await page.evaluate((y) => window.scrollTo(0, y), y);
    await sleep(140);
    const a = await page.evaluate(() => document.getAnimations().map((a) => `${a.animationName ?? a.transitionProperty} | ${a.effect?.getTiming().duration}ms | ${a.effect?.getTiming().easing}`));
    for (const k of a) tally.set(k, (tally.get(k) ?? 0) + 1);
  }
  r.scrollAnimations = [...tally.entries()].map(([k, n]) => ({ k, n })).sort((a, b) => b.n - a.n).slice(0, 15);

  // Tap/click to first paint (a rough INP proxy)
  r.tapToPaint = await page.evaluate(
    () =>
      new Promise((res) => {
        const el = [...document.querySelectorAll('button, [role=tab], summary')].find((e) => e.getBoundingClientRect().width > 0);
        if (!el) return res(null);
        const t0 = performance.now();
        requestAnimationFrame(() => requestAnimationFrame(() => res({ label: (el.textContent || '').trim().slice(0, 20), twoFramesMs: Math.round(performance.now() - t0) })));
      }),
  );
  result[w] = r;
  await ctx.close();
}
await browser.close();
await writeFile(`${out}/study.json`, JSON.stringify(result, null, 2));
console.log('wrote study.json');
