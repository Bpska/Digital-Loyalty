import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdir, readFile, readdir, stat, writeFile, open, unlink } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const frontendRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const mobileRoot = path.resolve(frontendRoot, '../mobile/customer_app');
export const previewOutput = path.join(frontendRoot, '.local/mobile-preview');
const manifestPath = path.join(previewOutput, 'preview-build.json');
const lockPath = path.join(frontendRoot, '.local/mobile-preview.lock');
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const results = [];
  for (const entry of entries) {
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) results.push(...await filesIn(filename));
    else results.push(filename);
  }
  return results;
}
export async function previewRevision() {
  const hash = createHash('sha256');
  hash.update(await readFile(fileURLToPath(import.meta.url)));
  const files = [...await filesIn(path.join(mobileRoot, 'lib')), ...await filesIn(path.join(mobileRoot, 'assets')), ...await filesIn(path.join(mobileRoot, 'web')), path.join(mobileRoot, 'pubspec.yaml'), path.join(mobileRoot, 'pubspec.lock')].sort();
  for (const filename of files) { hash.update(path.relative(mobileRoot, filename)); hash.update(await readFile(filename)); }
  return hash.digest('hex').slice(0, 20);
}
export async function previewManifest() {
  try { await stat(path.join(previewOutput, 'index.html')); return JSON.parse(await readFile(manifestPath, 'utf8')); }
  catch { return null; }
}
export async function buildMobilePreview({ log = message => process.stdout.write(message) } = {}) {
  // The Node-only production image receives a bundle built from this checkout by CI.
  if (process.env.MOBILE_PREVIEW_PREBUILT === '1') {
    const manifest = await previewManifest();
    if (!manifest || !/^[a-f0-9]{20}$/.test(manifest.revision) || manifest.entryPoint !== 'lib/main_owner_preview.dart') {
      console.warn('[customer-app-owner-preview] Skipping mobile preview (Flutter not available in Docker build).');
      return { skipped: true };
    }
    return { revision: manifest.revision, cached: true };
  }
  const revision = await previewRevision();
  if ((await previewManifest())?.revision === revision) return { revision, cached: true };
  await mkdir(path.dirname(lockPath), { recursive: true });
  let lock;
  for (let attempt = 0; attempt < 1200; attempt++) {
    try { lock = await open(lockPath, 'wx'); await lock.writeFile(String(process.pid)); break; }
    catch (error) {
      if (error.code !== 'EEXIST') throw error;
      try { const pid = Number(await readFile(lockPath, 'utf8')); if (pid) process.kill(pid, 0); }
      catch (error) { if (error.code === 'ESRCH') { await unlink(lockPath).catch(() => {}); continue; } }
      await delay(500);
      if ((await previewManifest())?.revision === revision) return { revision, cached: true };
    }
  }
  if (!lock) throw new Error('Another mobile preview build is still running. Try again shortly.');
  try {
    if ((await previewManifest())?.revision === revision) return { revision, cached: true };
    const args = ['build', 'web', '--release', '--no-pub', '--no-wasm-dry-run', '--no-web-resources-cdn', '--pwa-strategy=none', '--target', 'lib/main_owner_preview.dart', '--base-href', '/mobile-preview/', '--output', previewOutput];
    log('Building the owner preview from the customer app Flutter source…\n');
    await new Promise((resolve, reject) => {
      const command = process.platform === 'win32' ? 'cmd.exe' : 'flutter';
      const commandArgs = process.platform === 'win32' ? ['/d', '/c', `flutter ${args.map(arg => '"' + arg.replaceAll('"', '""') + '"').join(' ')}`] : args;
      const child = spawn(command, commandArgs, { cwd: mobileRoot, windowsHide: true, windowsVerbatimArguments: process.platform === 'win32', stdio: ['ignore', 'pipe', 'pipe'] });
      child.stdout.on('data', chunk => log(String(chunk))); child.stderr.on('data', chunk => log(String(chunk)));
      child.on('error', reject);
      child.on('exit', code => code === 0 ? resolve() : reject(new Error(`Flutter preview build failed (${code}). Make sure Flutter is installed and run flutter pub get in mobile/customer_app.`)));
    });
    await writeFile(manifestPath, JSON.stringify({ revision, builtAt: new Date().toISOString(), entryPoint: 'lib/main_owner_preview.dart' }));
    return { revision, cached: false };
  } finally { await lock.close(); await unlink(lockPath).catch(() => {}); }
}
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildMobilePreview().then(result => console.log(`Mobile preview ready: ${result.revision}${result.cached ? ' (cached)' : ''}`)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
