#!/usr/bin/env node
// Phase 4a QA. Dev-only: playwright-core + installed Chrome/Edge (HEYLANE_BROWSER to override).
//   pnpm build:sites && pnpm qa:phase4a
// Serves out/customer and out/business, each from its own root, and checks both:
//   - SEO: title, description, canonical, robots, og:image, JSON-LD (parses; no rating fields) vs reference/sitemap.csv
//   - robots.txt, sitemap.xml and og.png (1200x630) per site
//   - link crawl: every internal link and every link to the other site, including #anchor targets
//   - posters (reduced motion) for the pages the Phase 3b follow-up changed
// Output: reference/qa/phase-4a/{checks.json,crawl.json,posters/}

import { createServer } from 'node:http';
import { existsSync, statSync, createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'reference/qa/phase-4a');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml' };

function serve(dist, port) {
  const s = createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    const base = join(dist, p);
    const f = [base, join(base, 'index.html')].find((c) => existsSync(c) && statSync(c).isFile());
    if (!f) {
      res.writeHead(404, { 'content-type': 'text/plain' });
      res.end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(f)] ?? 'application/octet-stream' });
    createReadStream(f).pipe(res);
  });
  return new Promise((ok) => s.listen(port, () => ok(s)));
}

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

const ports = { customer: 4191, business: 4192 };
const origins = { customer: 'https://heylane.in', business: 'https://business.heylane.in' };
const servers = await Promise.all(['customer', 'business'].map((s) => serve(join(root, 'out', s), ports[s])));
const local = (s, path) => `http://localhost:${ports[s]}${path}`;
const norm = (s) => s.replace(/\s+/g, '').replace(/[.]+$/, '').toLowerCase();
const slugOf = (p) => p.replace(/^\/|\/$/g, '').replace(/\//g, '-') || 'home';

const sitemap = parseCsv(await readFile(join(root, 'reference/sitemap.csv'), 'utf8'));
const pages = sitemap.map((r) => ({ surface: r.surface, path: new URL(r.url).pathname, row: r }));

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

await mkdir(join(out, 'posters'), { recursive: true });
const checks = { pages: {}, sites: {} };
const failures = [];
const fail = (m) => failures.push(m);

// Site files
for (const s of ['customer', 'business']) {
  const robots = await (await fetch(local(s, '/robots.txt'))).text();
  const xml = await (await fetch(local(s, '/sitemap.xml'))).text();
  const locs = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  const og = Buffer.from(await (await fetch(local(s, '/og.png'))).arrayBuffer());
  const w = og.readUInt32BE(16);
  const h = og.readUInt32BE(20);
  const expected = pages.filter((p) => p.surface === s && p.row.indexing !== 'noindex').map((p) => origins[s] + p.path);
  const missing = expected.filter((u) => !locs.includes(u));
  const extra = locs.filter((u) => !expected.includes(u));
  checks.sites[s] = { robots: robots.trim().split('\n'), sitemapUrls: locs.length, sitemapMissing: missing, sitemapExtra: extra, og: `${w}x${h}`, ogType: og.slice(1, 4).toString() };
  if (!/Sitemap: https:\/\/[^/]+\/sitemap\.xml/.test(robots) || !robots.includes(origins[s])) fail(`${s}: robots.txt sitemap line wrong`);
  if (missing.length || extra.length) fail(`${s}: sitemap mismatch ${missing} ${extra}`);
  if (w !== 1200 || h !== 630) fail(`${s}: og.png is ${w}x${h}`);
}

const browser = await launch();

// Posters: pages the follow-up changed
const POSTER = new Set([
  ...['cafes', 'restaurants', 'accommodation', 'grocery-kirana', 'pharmacies', 'clinics', 'salons'].flatMap((c) => [`customer:discover-${c}`, `business:industries-${c}`]),
  'customer:safety', 'customer:lane-vibes', 'customer:bhubaneswar', 'customer:rides', 'customer:home',
  'business:pricing', 'business:industries', 'business:home', 'business:platform', 'business:loyalty', 'business:heylane-chat', 'business:solutions-pos-billing',
]);
const only = process.env.QA_ONLY?.split(',');

const crawlLinks = new Map(); // `${surface}${path}` -> Set of hrefs
for (const { surface, path, row } of pages) {
  const key = `${surface}:${slugOf(path)}`;
  if (only && !only.includes(key)) continue;
  const c = (checks.pages[key] = { surface, path });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(`pageerror ${e.message}`));
  page.on('console', (m) => m.type() === 'error' && !/404/.test(m.text()) && errors.push(`console ${m.text()}`));
  const res = await page.goto(local(surface, path), { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await sleep(500);
  const info = await page.evaluate(() => ({
    title: document.title,
    description: document.querySelector('meta[name=description]')?.content ?? '',
    canonical: document.querySelector('link[rel=canonical]')?.href ?? null,
    robots: document.querySelector('meta[name=robots]')?.content ?? null,
    ogImage: document.querySelector('meta[property="og:image"]')?.content ?? null,
    ogUrl: document.querySelector('meta[property="og:url"]')?.content ?? null,
    twImage: document.querySelector('meta[name="twitter:image"]')?.content ?? null,
    h1: document.querySelectorAll('h1').length,
    ld: [...document.querySelectorAll('script[type="application/ld+json"]')].map((s) => s.textContent),
  }));
  const expectedUrl = origins[surface] + path;
  let ldTypes = [];
  let ldOk = true;
  for (const t of info.ld) {
    try {
      const j = JSON.parse(t);
      ldTypes = j['@graph'].map((n) => n['@type']);
      if (/aggregateRating|ratingValue|reviewCount|"review"/.test(t)) ldOk = false;
    } catch {
      ldOk = false;
    }
  }
  const noindex = row.indexing === 'noindex';
  Object.assign(c, {
    status: res?.status(),
    errors,
    titleMatch: norm(info.title) === norm(row.title),
    descMatch: norm(info.description) === norm(row.description),
    canonicalOk: info.canonical === expectedUrl,
    ogOk: info.ogImage === `${origins[surface]}/og.png` && info.twImage === info.ogImage && info.ogUrl === expectedUrl,
    robots: info.robots,
    // Pre-launch every page is noindex; the sitemap's own noindex pages stay noindex after launch (lib/seo.ts)
    robotsOk: !!info.robots && /noindex/.test(info.robots),
    h1Count: info.h1,
    jsonld: noindex ? (info.ld.length === 0 ? 'none (noindex page)' : 'present') : ldTypes.join(','),
    jsonldOk: noindex ? true : ldOk && ['Organization', 'WebSite', 'WebPage', 'BreadcrumbList'].every((t) => ldTypes.includes(t)),
  });
  for (const [k, ok] of Object.entries({ status200: c.status === 200, titleMatch: c.titleMatch, descMatch: c.descMatch, canonicalOk: c.canonicalOk, ogOk: c.ogOk, robotsOk: c.robotsOk, jsonldOk: c.jsonldOk, oneH1: c.h1Count === 1, noErrors: errors.length === 0 })) {
    if (!ok) fail(`${key}: ${k}`);
  }
  // Links for the crawl
  crawlLinks.set(`${surface}${path}`, await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.getAttribute('href'))));
  if (POSTER.has(key)) {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      const total = await page.evaluate(() => document.documentElement.scrollHeight);
      for (let y = 0; y < total; y += 700) {
        await page.evaluate((y) => window.scrollTo(0, y), y);
        await sleep(50);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      await sleep(300);
      await page.screenshot({ path: join(out, 'posters', `${key.replace(':', '-')}-${width}.png`), fullPage: true });
    }
  }
  await ctx.close();
}

// Link crawl, both sites: internal links and links to the other site's domain, with #anchor targets
const crawl = { checked: 0, unique: 0, broken: [] };
const cache = new Map(); // url -> {status, ids}
const unique = new Set();
async function fetchPage(url) {
  if (!cache.has(url)) {
    const r = await fetch(url);
    const html = r.headers.get('content-type')?.includes('html') ? await r.text() : '';
    cache.set(url, { status: r.status, ids: new Set([...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])) });
  }
  return cache.get(url);
}
for (const [from, hrefs] of crawlLinks) {
  const surface = from.startsWith('customer') ? 'customer' : 'business';
  const fromPath = from.slice(surface.length);
  for (const href of hrefs) {
    if (!href || /^(mailto:|tel:|javascript:)/.test(href)) continue;
    let target;
    if (/^https?:\/\//.test(href)) {
      const u = new URL(href);
      const s = Object.entries(origins).find(([, o]) => o === u.origin)?.[0];
      if (!s) continue; // genuinely external
      target = { s, path: u.pathname, hash: u.hash.slice(1) };
    } else {
      const u = new URL(href, `http://x${fromPath}`);
      target = { s: surface, path: u.pathname, hash: u.hash.slice(1) };
    }
    const key = `${surface}${fromPath} -> ${target.s}${target.path}#${target.hash}`;
    unique.add(`${target.s}${target.path}#${target.hash}`);
    crawl.checked++;
    const pg = await fetchPage(local(target.s, target.path));
    if (pg.status !== 200) crawl.broken.push({ link: key, problem: `status ${pg.status}` });
    else if (target.hash && !pg.ids.has(target.hash)) crawl.broken.push({ link: key, problem: 'anchor id not found' });
  }
}
crawl.unique = unique.size;
if (crawl.broken.length) fail(`crawl: ${crawl.broken.length} broken links`);

await browser.close();
servers.forEach((s) => s.close());
await writeFile(join(out, 'checks.json'), JSON.stringify(checks, null, 2));
await writeFile(join(out, 'crawl.json'), JSON.stringify(crawl, null, 2));
const n = Object.keys(checks.pages).length;
console.log(`pages ${n}, links checked ${crawl.checked} (${crawl.unique} unique), broken ${crawl.broken.length}`);
if (failures.length) {
  console.log(`FAILURES (${failures.length}):\n${failures.slice(0, 60).join('\n')}`);
  process.exit(1);
}
console.log('phase 4a QA: all checks passed');
