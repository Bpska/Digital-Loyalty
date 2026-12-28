import { cn } from '@/lib/cn';
import { photoSrc, photoSrcSet, PHOTO_SIZE, type PhotoKey } from '@/content/images';

/**
 * A graded owner photo: AVIF first, WebP fallback, three widths (content/images.ts).
 * Always sized and lazy unless `priority`. Decorative by default (alt "").
 * `className` sizes and positions the <picture> box; the image always covers it. (A
 * `display: contents` picture would let its <source> children take grid cells.)
 */
export function Photo({
  k,
  sizes,
  className,
  alt = '',
  priority,
  objectPosition,
}: {
  k: PhotoKey;
  /** The rendered width, as a sizes attribute. Small slots pass e.g. "120px". */
  sizes: string;
  className?: string;
  alt?: string;
  priority?: boolean;
  /** CSS object-position for the cover crop, e.g. "50% 30%" */
  objectPosition?: string;
}) {
  return (
    <picture className={cn('block overflow-hidden', className)}>
      <source type="image/avif" srcSet={photoSrcSet(k, 'avif')} sizes={sizes} />
      <source type="image/webp" srcSet={photoSrcSet(k, 'webp')} sizes={sizes} />
      <img
        src={photoSrc(k)}
        alt={alt}
        width={PHOTO_SIZE.width}
        height={PHOTO_SIZE.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : undefined}
        className="block size-full object-cover"
        style={objectPosition ? { objectPosition } : undefined}
      />
    </picture>
  );
}
