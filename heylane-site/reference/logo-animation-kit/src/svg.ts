import { artwork } from './artwork';

export type LogoVariant = 'horizontal' | 'wordmark' | 'business' | 'symbol';
export type LogoTheme = 'brand' | 'reverse';
export const BRAND = { black: '#000000', emerald: '#007F5F', white: '#FFFFFF' } as const;
export const VIEWBOXES: Record<LogoVariant, string> = {
  wordmark: '-49.8732 -50.1329 1274.9467 344.155',
  horizontal: '-50 -50.1329 1643.5735 344.155',
  business: '-50 -50.1329 1765.0735 482.6259',
  symbol: '-50 -50 590 475',
};
let sequence = 0;
const safeId = (value: string) => value.replace(/[^a-zA-Z0-9_-]/g, '-');
export function createId() { return `heylane-${++sequence}`; }

/** Trusted, local path data only. No user input is inserted as SVG markup. */
export function getLogoSvg(options: {
  variant?: LogoVariant; theme?: LogoTheme; idPrefix?: string;
} = {}): string {
  const variant = options.variant ?? 'horizontal';
  const reverse = options.theme === 'reverse';
  const id = safeId(options.idPrefix ?? createId());
  const green = reverse ? BRAND.white : BRAND.emerald;
  const black = reverse ? BRAND.white : BRAND.black;
  const symbol = `<g data-hl-symbol clip-path="url(#${id}-symbol-clip)" fill="${green}">
    <path data-part="upper-ribbon" d="${artwork.symbol.TOP}"/>
    <path data-part="lower-ribbon" fill-rule="evenodd" d="${artwork.symbol.MAIN} ${artwork.symbol.PIN} ${artwork.symbol.HOLE}"/>
  </g>`;
  const letters = artwork.glyphs.map((g, i) => `<g data-hl-letter="${i}" clip-path="url(#${id}-letter-${i}-clip)">
    <path id="${id}-${g.id}" fill="${i < 3 ? black : green}" fill-rule="evenodd" d="${g.d}"/>
  </g>`).join('');
  const masks = artwork.glyphs.map((g, i) => {
    const [x0, y0, x1, y1] = g.bbox;
    return `<clipPath id="${id}-letter-${i}-clip" clipPathUnits="userSpaceOnUse"><rect data-hl-letter-clip="${i}" x="${x0 - 2}" y="${y0 - 2}" width="${x1 - x0 + 4}" height="${y1 - y0 + 4}"/></clipPath>`;
  }).join('');
  let body = '';
  if (variant === 'wordmark') body = letters;
  if (variant === 'symbol') body = symbol;
  if (variant === 'horizontal') body = `<g transform="translate(0 .136) scale(.65)">${symbol}</g><g transform="translate(368.5 0)">${letters}</g>`;
  if (variant === 'business') {
    const b = artwork.business.bbox;
    const scale = 620 / (b[2] - b[0]);
    body = `<g transform="translate(0 30) scale(.9)">${symbol}</g><g transform="translate(490 0)">${letters}</g>
    <g data-hl-descriptor transform="translate(767.5367 278)"><path fill="${black}" fill-rule="evenodd" transform="scale(${scale.toFixed(4)}) translate(${(-b[0]).toFixed(4)} ${(-b[1]).toFixed(4)})" d="${artwork.business.d}"/></g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEWBOXES[variant]}" role="img" aria-labelledby="${id}-title" style="display:block;width:100%;height:auto;overflow:visible">
    <title id="${id}-title">${variant === 'business' ? 'HeyLane Business' : 'HeyLane'}</title>
    <defs><clipPath id="${id}-symbol-clip" clipPathUnits="userSpaceOnUse"><rect data-hl-symbol-clip x="-30" y="-30" width="550" height="435" rx="50"/></clipPath>${masks}</defs>
    ${body}
  </svg>`;
}

export const glyphBounds = artwork.glyphs.map(g => g.bbox);
