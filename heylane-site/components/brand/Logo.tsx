import type { CSSProperties } from 'react';
import { logoArt, type LogoVariant } from './logo-art';

export type { LogoVariant };

/** Wordmark cap height in artwork units (brand/source/geometry.json → wordmark.nominal_cap_height) */
const CAP_UNITS = 200;

const defaultLabels: Record<LogoVariant, string> = {
  wordmark: 'HeyLane',
  'wordmark-reverse': 'HeyLane',
  'wordmark-mono': 'HeyLane',
  horizontal: 'HeyLane',
  'horizontal-reverse': 'HeyLane',
  business: 'HeyLane Business',
  'business-reverse': 'HeyLane Business',
  symbol: 'HeyLane',
  'symbol-reverse': 'HeyLane',
  'symbol-small': 'HeyLane',
};

type LogoProps = {
  variant: LogoVariant;
  /**
   * Size by visible height, never by width (03-DESIGN.md → Logo usage).
   * - `height`: total visible height of the artwork, in px
   * - `capHeight`: height of the wordmark capitals, in px (wordmark and horizontal variants)
   */
  height?: number;
  capHeight?: number;
  /** Accessible name. Pass `null` when the logo sits inside a link that already has a name. */
  label?: string | null;
  className?: string;
  style?: CSSProperties;
};

/** Height in px of one artwork unit, given a cap height. Exported for layout maths. */
export function logoSize(variant: LogoVariant, opts: { height?: number; capHeight?: number }) {
  const [, , w, h] = logoArt[variant].viewBox;
  let height = opts.height ?? 32;
  if (opts.capHeight !== undefined) {
    // The wordmark sits at scale 1 in the wordmark and horizontal lockups
    height = (opts.capHeight / CAP_UNITS) * h;
  }
  return { width: (height * w) / h, height };
}

/**
 * The official HeyLane artwork from brand/svg/, with the clear-space padding trimmed
 * from the viewBox so it can be aligned precisely in UI. Never recolour or redraw.
 */
export function Logo({ variant, height, capHeight, label, className, style }: LogoProps) {
  const art = logoArt[variant];
  const size = logoSize(variant, { height, capHeight });
  const name = label === undefined ? defaultLabels[variant] : label;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={art.viewBox.join(' ')}
      width={+size.width.toFixed(2)}
      height={+size.height.toFixed(2)}
      className={className}
      style={{ display: 'block', flex: 'none', overflow: 'visible', ...style }}
      role={name ? 'img' : undefined}
      aria-label={name ?? undefined}
      aria-hidden={name ? undefined : true}
      focusable="false"
      dangerouslySetInnerHTML={{ __html: art.markup }}
    />
  );
}
