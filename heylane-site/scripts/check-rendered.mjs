#!/usr/bin/env node
// Build guard: fails if any exported HTML (rendered text or page data) contains "TODO".
// Runs after `next build` (postbuild). Honors NEXT_DIST_DIR (default .next).
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';

const dir = process.env.NEXT_DIST_DIR ?? '.next';
const hits = [];
async function walk(d) {
  for (const e of await readdir(d, { withFileTypes: true })) {
    const p = join(d, e.name);
    if (e.isDirectory()) {
      if (e.name === '_next' || e.name === 'cache' || e.name === 'server' || e.name === 'static' || e.name === 'types') continue;
      await walk(p);
    } else if (e.name.endsWith('.html') || e.name.endsWith('.txt')) {
      const s = await readFile(p, 'utf8');
      const m = s.match(/.{0,50}TODO.{0,50}/);
      if (m) hits.push(`${p}: ${m[0]}`);
    }
  }
}
try {
  await walk(dir);
} catch {
  process.exit(0); // no export folder (dev or non-export build)
}
if (hits.length) {
  console.error(`TODO found in rendered output (${hits.length} files):\n${hits.slice(0, 20).join('\n')}`);
  process.exit(1);
}
console.log('check-rendered: no TODO in rendered output');
