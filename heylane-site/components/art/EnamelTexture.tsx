import { SYMBOL_TOP } from '@/components/three/symbol-paths';
import { cn } from '@/lib/cn';

/**
 * The surface of an enamelled object, for pass cards (03-DESIGN.md → Visual quality bar):
 * a fine fired-enamel grain (SVG feTurbulence) plus the lane ribbon from the official symbol
 * printed as a micro-pattern at 4% opacity. Static: no moving sheen.
 *
 * Both layers live in one SVG data URI used as a background image, so the browser rasterises
 * the tile once and reuses it; filters never re-run while the cards fan or tilt.
 * Place it as the first child of a `relative overflow-hidden` card.
 */

type Tone = 'dark' | 'light';

/** 2 ribbons per 96px tile, offset like a brick bond. The ribbon is 200×200 units → 14px. */
const TILE = 96;
const SCALE = 14 / 200;

function tile(tone: Tone) {
  const ink = tone === 'dark' ? '#ffffff' : '#000000';
  // Grain: fractal noise, desaturated, then mapped to a soft alpha so it reads as fired enamel,
  // not as a photographic filter
  const grain = tone === 'dark' ? 0.13 : 0.09;
  const ribbon = (x: number, y: number) =>
    `<path transform="translate(${x} ${y}) scale(${SCALE})" d="${SYMBOL_TOP}" fill="${ink}" fill-opacity="0.04"/>`;
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${TILE}" height="${TILE}" viewBox="0 0 ${TILE} ${TILE}">` +
    `<filter id="g" x="0" y="0" width="100%" height="100%">` +
    `<feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="7" stitchTiles="stitch"/>` +
    `<feColorMatrix type="matrix" values="0 0 0 0 ${tone === 'dark' ? 1 : 0}  0 0 0 0 ${tone === 'dark' ? 1 : 0}  0 0 0 0 ${tone === 'dark' ? 1 : 0}  0 0 0 ${grain * 2.4} ${-grain * 0.7}"/>` +
    `</filter>` +
    `<rect width="${TILE}" height="${TILE}" filter="url(#g)"/>` +
    ribbon(17, 17) +
    ribbon(17 + TILE / 2, 17 + TILE / 2) +
    `</svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

const TILES: Record<Tone, string> = { dark: tile('dark'), light: tile('light') };

export function EnamelTexture({ tone, className }: { tone: Tone; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 rounded-[inherit]', className)}
      style={{ backgroundImage: TILES[tone], backgroundSize: `${TILE}px ${TILE}px` }}
    />
  );
}
