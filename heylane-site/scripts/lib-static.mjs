// Shared by the phase 4b QA scripts: serve out/<site> from its own root, launch Chrome/Edge.
import { createServer } from 'node:http';
import { existsSync, statSync, createReadStream } from 'node:fs';
import { extname, join } from 'node:path';
import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { chromium } from 'playwright-core';

const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.json': 'application/json', '.txt': 'text/plain', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json', '.ico': 'image/x-icon' };

export function serve(dist, port) {
  const s = createServer((req, res) => {
    const p = decodeURIComponent(req.url.split('?')[0].split('#')[0]);
    const base = join(dist, p);
    const f = [base, join(base, 'index.html')].find((c) => existsSync(c) && statSync(c).isFile());
    if (!f) {
      const nf = join(dist, '404.html');
      res.writeHead(404, { 'content-type': 'text/html' });
      if (existsSync(nf)) createReadStream(nf).pipe(res);
      else res.end('not found');
      return;
    }
    const type = MIME[extname(f)] ?? 'application/octet-stream';
    // Compress text like a real static host does (gzip stands in for brotli)
    if (/^(text\/|image\/svg|application\/(json|xml|manifest))/.test(type) && /gzip/.test(req.headers['accept-encoding'] ?? '')) {
      res.writeHead(200, { 'content-type': type, 'content-encoding': 'gzip', vary: 'accept-encoding', 'cache-control': 'no-store' });
      res.end(gzipSync(readFileSync(f)));
      return;
    }
    res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' });
    createReadStream(f).pipe(res);
  });
  return new Promise((ok) => s.listen(port, () => ok(s)));
}

export async function launchChrome(extra = []) {
  const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', ...extra];
  if (process.env.HEYLANE_BROWSER) return chromium.launch({ executablePath: process.env.HEYLANE_BROWSER, args });
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args });
    } catch {}
  }
  throw new Error('No Chrome or Edge found. Set HEYLANE_BROWSER.');
}

export const ports = { customer: 4291, business: 4292 };
export const PAGES = {
  customer: ['/', '/discover/restaurants/'],
  business: ['/', '/pricing/', '/heylane-chat/'],
};
