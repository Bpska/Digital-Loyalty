import type { ReactNode } from 'react';
import { Tag } from '@/components/ui/Tag';
import type { Hero } from '@/content/pages/types';
import type { Audience } from '@/lib/site';
import { cn } from '@/lib/cn';
import { ButtonRow, pageH1 } from './links';

/**
 * The top of an inner page: label, h1, lead and buttons on the left, `media` (a demo, a photo or
 * nothing) on the right from 960px. `night` is the dark hero used on the homepages (the header
 * turns transparent over it); the default is paper. The h1 is the page's only h1.
 */
export function PageHero({ hero, audience, media, id = 'page-hero', align = 'center', tight }: { hero: Hero; audience: Audience; media?: ReactNode; id?: string; align?: 'center' | 'end'; tight?: boolean }) {
  const night = hero.tone === 'night';
  return (
    <section
      id="hero"
      data-header-theme={night ? 'night' : undefined}
      aria-labelledby={id}
      className={cn('pt-[calc(var(--header-h)+48px)]', tight ? 'pb-10 md:pb-14' : 'pb-16 md:pb-24', night ? 'bg-night text-white' : 'bg-paper text-ink')}
    >
      <div className={cn('container-hl grid gap-12 md:gap-16', media ? 'md:grid-cols-[1fr_1fr]' : 'md:grid-cols-[1.4fr_1fr]', align === 'center' ? 'md:items-center' : 'md:items-end')}>
        <div>
          {hero.eyebrow && <Tag tone={night ? 'night' : 'mint'}>{hero.eyebrow}</Tag>}
          <h1 id={id} className={cn(pageH1, hero.eyebrow && 'mt-6')}>
            {hero.h1}
          </h1>
          <p className={cn('mt-6 max-w-[46ch] text-lead', night ? 'text-white/75' : 'text-ink-2')}>{hero.lead}</p>
          {hero.ctas && hero.ctas.length > 0 && <ButtonRow links={hero.ctas} audience={audience} onNight={night} className="mt-9 flex flex-wrap gap-3" />}
        </div>
        {media && <div className="min-w-0">{media}</div>}
      </div>
    </section>
  );
}
