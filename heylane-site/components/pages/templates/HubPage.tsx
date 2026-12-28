import Link from '@/components/ui/Link';
import { ArrowUpRight } from 'lucide-react';
import { Icon } from '@/components/ui/Icon';
import { Photo } from '@/components/ui/Photo';
import { categoryPhoto, industryPhoto } from '@/content/images';
import type { HubPageContent } from '@/content/pages/types';
import { siteHref, type Audience } from '@/lib/site';
import { Blocks } from '../Blocks';
import { PageHero } from '../PageHero';

/**
 * HubPage (both sites): a list of child pages as photo rows, then blocks. /discover/ lists the
 * seven places (customer photos), /industries/ the seven business types (business photos).
 */
export function HubPage({ content, audience }: { content: HubPageContent; audience: Audience }) {
  const photo = content.photos === 'business' ? industryPhoto : categoryPhoto;
  return (
    <>
      <PageHero hero={content.hero} audience={audience} tight />
      <section aria-label={content.hero.eyebrow ?? content.hero.h1} className="bg-paper pb-20 md:pb-28">
        <div className="container-hl">
          <ul className="border-b border-line">
            {content.items.map((it) => (
              <li key={it.slug} className="border-t border-line">
                <Link href={siteHref(audience, it.href)} className="group grid grid-cols-[112px_1fr_auto] items-center gap-5 py-5 md:grid-cols-[240px_1fr_auto] md:gap-10 md:py-6">
                  <Photo
                    k={photo(it.slug)}
                    sizes="(min-width: 960px) 240px, 112px"
                    className="aspect-[3/2] rounded-card bg-card [&_img]:transition-transform [&_img]:duration-[var(--dur-tab)] [&_img]:ease-[var(--ease-expo-out)] group-hover:[&_img]:scale-[1.03]"
                  />
                  <span>
                    <b className="link-draw block pb-0.5 font-display text-[22px] leading-tight font-semibold tracking-[-0.02em] md:inline-block md:text-[32px]">{it.title}</b>
                    <span className="mt-1.5 block text-ink-2 md:text-lead">{it.line}</span>
                  </span>
                  <span className="grid size-11 place-items-center rounded-full text-ink shadow-[inset_0_0_0_1.5px_var(--color-line)] transition-[background-color,color] duration-[var(--dur-hover)] group-hover:bg-ink group-hover:text-white">
                    <Icon icon={ArrowUpRight} />
                    <span className="sr-only">Open {it.title}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <Blocks blocks={content.blocks} audience={audience} start="card" />
    </>
  );
}
