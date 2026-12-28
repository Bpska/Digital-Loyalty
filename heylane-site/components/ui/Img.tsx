import type { ComponentPropsWithoutRef } from 'react';

type ImgProps = Omit<ComponentPropsWithoutRef<'img'>, 'width' | 'height' | 'alt'> & {
  src: string;
  /** Decorative images pass "" */
  alt: string;
  width: number;
  height: number;
  /** true for the LCP image only */
  priority?: boolean;
};

/**
 * Plain <img> for the static export (images.unoptimized). Always sized, lazy by default.
 * Phase 4 swaps sources for pre-generated AVIF/WebP sizes (07-KNOWN-ISSUES.md → Image weights).
 */
export function Img({ priority, loading, decoding, alt, ...rest }: ImgProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- static export; sizes are pre-generated
    <img alt={alt} loading={priority ? 'eager' : (loading ?? 'lazy')} decoding={decoding ?? 'async'} fetchPriority={priority ? 'high' : undefined} {...rest} />
  );
}
