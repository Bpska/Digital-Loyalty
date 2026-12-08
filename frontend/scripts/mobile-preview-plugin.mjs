import { readFile, cp, stat } from 'node:fs/promises';
import path from 'node:path';
import { watch } from 'node:fs';
import { buildMobilePreview, previewManifest, mobileRoot, previewOutput } from './mobile-preview-build.mjs';

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.json': 'application/json', '.wasm': 'application/wasm', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff2': 'font/woff2', '.bin': 'application/octet-stream' };
export function mobilePreviewPlugin() {
  let status = { state: 'pending' }; let pending; let enabled = false; let timer; let server; let outputDir; let isBuild = false; let watchers = [];
  const stopWatching = () => { clearTimeout(timer); watchers.forEach(watcher => watcher.close()); watchers = []; };
  const build = async () => {
    if (pending) return pending;
    status = { ...status, state: 'building', error: undefined };
    pending = buildMobilePreview({ log: message => server ? server.config.logger.info(`[mobile-preview] ${message.trim()}`) : process.stdout.write(message) })
      .then(async result => { status = { state: 'ready', ...await previewManifest() }; server?.ws.send({ type: 'custom', event: 'mobile-preview:updated', data: { revision: result.revision } }); return result; })
      .catch(error => { status = { ...status, state: 'error', error: error.message }; throw error; })
      .finally(() => { pending = null; });
    return pending;
  };
  return {
    name: 'customer-app-owner-preview',
    configResolved(config) { outputDir = path.resolve(config.root, config.build.outDir); isBuild = config.command === 'build'; },
    async buildStart() { if (isBuild) await build(); },
    async closeBundle() { stopWatching(); if (isBuild && status.state === 'ready' && !status.skipped) await cp(previewOutput, path.join(outputDir, 'mobile-preview'), { recursive: true }).catch(() => {}); },
    configureServer(viteServer) {
      server = viteServer;
      const sources = ['lib', 'assets', 'web', 'pubspec.yaml', 'pubspec.lock'].map(file => path.join(mobileRoot, file));
      const changed = () => {
        if (!enabled) return;
        clearTimeout(timer); timer = setTimeout(async () => {
          try { if (pending) await pending.catch(() => {}); await build(); } catch (error) { server.config.logger.error(error.message); }
        }, 500);
      };
      watchers = sources.map((source, index) => watch(source, { recursive: index < 3 }, changed));
      server.httpServer?.on('close', stopWatching);
      server.middlewares.use(async (req, res, next) => {
        const url = new URL(req.url, 'http://localhost');
        if (url.pathname === '/__mobile-preview/status') {
          if (!enabled || url.searchParams.has('retry')) { enabled = true; void build().catch(error => server.config.logger.error(error.message)); }
          res.setHeader('Content-Type', 'application/json'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(status)); return;
        }
        if (!url.pathname.startsWith('/mobile-preview/')) { next(); return; }
        try {
          const relative = decodeURIComponent(url.pathname.slice('/mobile-preview/'.length)) || 'index.html';
          const filename = path.resolve(previewOutput, relative);
          if (!filename.startsWith(previewOutput + path.sep)) { res.statusCode = 403; res.end(); return; }
          if (!(await stat(filename)).isFile()) throw new Error('Not a preview asset');
          res.setHeader('Content-Type', mime[path.extname(filename)] || 'application/octet-stream');
          res.setHeader('Cache-Control', 'no-store'); res.end(await readFile(filename));
        } catch { res.statusCode = 404; res.end('Mobile preview is not built yet.'); }
      });
    },
  };
}
