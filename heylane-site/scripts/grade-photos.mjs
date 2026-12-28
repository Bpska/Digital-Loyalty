// Grades the owner's photos in assets/raw/ and exports AVIF + WebP sizes to public/images/photos/
// (docs/08-DIRECTION-V2.md → Photos). One consistent grade: a slight warm tone and a fine grain.
// The sources are 1536 px wide, so the largest export is 1536, never upscaled to 1920.
// Uses the sharp that Next.js already installs (no new dependency). Run: node scripts/grade-photos.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readdirSync } from 'node:fs';
import { join, parse } from 'node:path';

const require = createRequire(createRequire(import.meta.url).resolve('next/package.json'));
const sharp = require('sharp');

const RAW = 'assets/raw';
const OUT = 'public/images/photos';
const WIDTHS = [640, 1280, 1536];
mkdirSync(OUT, { recursive: true });

/** Deterministic grain: grey noise around mid-grey, blended with soft-light at low strength */
function grain(w, h, seed = 7) {
  const buf = Buffer.alloc(w * h);
  let s = seed;
  for (let i = 0; i < buf.length; i++) {
    // Two LCG draws → a rough triangle distribution, so the grain stays fine, not speckled
    s = (s * 1664525 + 1013904223) >>> 0;
    const a = s / 2 ** 32;
    s = (s * 1664525 + 1013904223) >>> 0;
    const b = s / 2 ** 32;
    buf[i] = Math.round(128 + (a + b - 1) * 26);
  }
  return sharp(buf, { raw: { width: w, height: h, channels: 1 } }).png().toBuffer();
}

for (const file of readdirSync(RAW).filter((f) => f.endsWith('.png'))) {
  const key = parse(file).name;
  for (const w of WIDTHS) {
    const meta = await sharp(join(RAW, file)).metadata();
    const h = Math.round((meta.height / meta.width) * w);
    const base = await sharp(join(RAW, file))
      .resize(w, h, { kernel: 'lanczos3' })
      // Warm: a touch more red, a touch less blue; a hair of lift in the shadows
      .recomb([
        [1.035, 0.01, 0],
        [0, 1.0, 0],
        [0, 0.01, 0.94],
      ])
      .linear(0.98, 3)
      .modulate({ saturation: 0.97 })
      .toBuffer();
    const graded = sharp(base).composite([{ input: await grain(w, h, w), blend: 'soft-light' }]);
    await graded.clone().avif({ quality: 52, effort: 6 }).toFile(join(OUT, `${key}-${w}.avif`));
    await graded.clone().webp({ quality: 74, effort: 6 }).toFile(join(OUT, `${key}-${w}.webp`));
  }
  console.log('graded', key);
}
