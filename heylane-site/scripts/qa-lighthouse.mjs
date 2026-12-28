#!/usr/bin/env node
// Lighthouse (mobile, default throttling) on the launch pages of both built sites.
//   HEYLANE_QA_TOOLS=<dir with lighthouse + chrome-launcher installed> node scripts/qa-lighthouse.mjs [label]
// Dev-only: lighthouse is NOT a project dependency. Output: reference/qa/phase-4b/lighthouse-<label>.json
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { serve, ports, PAGES } from './lib-static.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tools = process.env.HEYLANE_QA_TOOLS;
if (!tools) throw new Error('Set HEYLANE_QA_TOOLS to a folder with lighthouse and chrome-launcher installed.');
const req = createRequire(join(tools, 'x.js'));
const { default: lighthouse } = await import(pathToFileURL(req.resolve('lighthouse')).href);
const chromeLauncher = req('chrome-launcher');
const label = process.argv[2] ?? 'after';
const only = process.argv[3];
const out = join(root, 'reference/qa/phase-4b');
await mkdir(out, { recursive: true });
const servers = await Promise.all(['customer', 'business'].map((s) => serve(join(root, 'out', s), ports[s])));
const chrome = await chromeLauncher.launch({
  chromePath: process.env.HEYLANE_BROWSER,
  chromeFlags: ['--headless=new', '--no-sandbox'],
});
const res = {};
for (const site of ['customer', 'business']) {
  for (const path of PAGES[site]) {
    const key = `${site}${path}`;
    if (only && !key.includes(only)) continue;
    const r = await lighthouse(`http://localhost:${ports[site]}${path}`, { port: chrome.port, output: 'json', logLevel: 'error' });
    if (process.env.HEYLANE_LH_DUMP) await writeFile(join(process.env.HEYLANE_LH_DUMP, key.replace(/\W+/g, '_') + '.json'), JSON.stringify(r.lhr));
    const c = r.lhr.categories;
    const a = r.lhr.audits;
    res[key] = {
      perf: Math.round(c.performance.score * 100),
      a11y: Math.round(c.accessibility.score * 100),
      bp: Math.round(c['best-practices'].score * 100),
      seo: Math.round(c.seo.score * 100),
      LCP: a['largest-contentful-paint'].displayValue,
      TBT: a['total-blocking-time'].displayValue,
      CLS: a['cumulative-layout-shift'].displayValue,
      fails: Object.values(a).filter((x) => x.score !== null && x.score < 0.9 && x.scoreDisplayMode !== 'informative' && !/^(largest|total|cumulative|first|speed|interactive|max)/.test(x.id)).map((x) => x.id).slice(0, 12),
    };
    console.log(key, JSON.stringify(res[key]));
  }
}
await chrome.kill();
servers.forEach((s) => s.close());
await writeFile(join(out, `lighthouse-${label}.json`), JSON.stringify(res, null, 2));
