#!/usr/bin/env node
// Builds each site's favicons and app icons from the approved symbol paths in brand/svg/HeyLane-App-Icon.svg.
//   node scripts/make-icons.mjs  ->  public/icons/{customer,business}/
// customer: emerald tile (the existing app icon). business: night-green tile, so the two tabs differ.
// Uses the sharp that Next.js already installs (no new dependency).
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const sharp = createRequire(createRequire(join(process.cwd(), 'x.js')).resolve('next/package.json'))('sharp');
const src = readFileSync('brand/svg/HeyLane-App-Icon.svg', 'utf8');
const symbol = src.match(/<g id="symbol"[\s\S]*?<\/g>/)[0]; // the approved white symbol, untouched
const tiles = { customer: '#007F5F', business: '#0B3328' };

const svg = (bg, { scale = 0.8, rx = 104 } = {}) => {
  // The symbol is 490 x 375 units; centre it in the 512 tile at the given scale
  const x = (512 - 490 * scale) / 2;
  const y = (512 - 375 * scale) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><rect width="512" height="512" rx="${rx}" fill="${bg}"/><g transform="translate(${x} ${y}) scale(${scale})">${symbol}</g></svg>`;
};

// PNG-in-ICO: one 32 x 32 image
function ico(png) {
  const head = Buffer.alloc(22);
  head.writeUInt16LE(0, 0);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(1, 4);
  head.writeUInt8(32, 6);
  head.writeUInt8(32, 7);
  head.writeUInt16LE(1, 10);
  head.writeUInt16LE(32, 12);
  head.writeUInt32LE(png.length, 14);
  head.writeUInt32LE(22, 18);
  return Buffer.concat([head, png]);
}

for (const [site, bg] of Object.entries(tiles)) {
  const dir = join('public/icons', site);
  mkdirSync(dir, { recursive: true });
  const tile = svg(bg);
  writeFileSync(join(dir, 'icon.svg'), tile);
  const png = (s, input = tile) => sharp(Buffer.from(input), { density: 384 }).resize(s, s).png().toBuffer();
  const p32 = await png(32);
  writeFileSync(join(dir, 'favicon-32.png'), p32);
  writeFileSync(join(dir, 'favicon.ico'), ico(p32));
  writeFileSync(join(dir, 'apple-touch-icon.png'), await sharp(Buffer.from(svg(bg, { rx: 0 })), { density: 384 }).resize(180, 180).png().toBuffer());
  writeFileSync(join(dir, 'icon-192.png'), await png(192));
  writeFileSync(join(dir, 'icon-512.png'), await png(512));
  // Maskable: full-bleed tile, symbol inside the 80% safe zone
  writeFileSync(join(dir, 'icon-maskable-512.png'), await sharp(Buffer.from(svg(bg, { rx: 0, scale: 0.6 })), { density: 384 }).resize(512, 512).png().toBuffer());
  console.log(`icons: ${dir}`);
}
