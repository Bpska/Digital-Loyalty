import { IndustryCard } from '@/components/demos/business/IndustryCard';
import { Photo } from '@/components/ui/Photo';
import type { PhotoKey } from '@/content/images';
import { cn } from '@/lib/cn';

/**
 * One industry's photo with its product UI card beside it (docs/08 → Industries; framing in
 * content/images.ts → INDUSTRY_FRAME). From 960px the photo fills the whole frame and the card sits
 * inside its right third, overlapping the photo; on mobile the card rises over the photo's
 * bottom edge. Used by the homepage industry tabs and by the industry pages.
 * `rise` marks the parts the tabs animate in (`data-rise`). `className` sets the panel colour behind the card.
 */
export function IndustryFrame({
  slug,
  photo,
  objectPosition,
  alt = '',
  rise,
  className,
}: {
  slug: string;
  photo: PhotoKey;
  objectPosition?: string;
  alt?: string;
  rise?: boolean;
  className?: string;
}) {
  const r = rise ? { 'data-rise': '' } : {};
  return (
    <div className={cn('relative md:h-[min(520px,56svh)] md:overflow-hidden md:rounded-[28px] md:bg-paper', className)}>
      <div {...r} className="relative aspect-[4/3] overflow-hidden rounded-[28px] bg-paper sm:aspect-[16/9] md:absolute md:inset-y-0 md:-left-[25%] md:aspect-auto md:w-[125%] md:rounded-[28px]">
        <Photo k={photo} sizes="(min-width: 1320px) 880px, 100vw" alt={alt} objectPosition={objectPosition} className="absolute inset-0 size-full object-cover" />
      </div>
      <div {...r} className="relative z-10 -mt-20 px-3 sm:px-6 md:absolute md:inset-y-0 md:right-0 md:mt-0 md:flex md:w-[38%] md:items-end md:px-0 md:pr-8 md:pb-6 md:pl-0">
        <IndustryCard slug={slug} />
      </div>
    </div>
  );
}
