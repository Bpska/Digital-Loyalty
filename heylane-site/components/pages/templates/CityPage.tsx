import { Tag } from '@/components/ui/Tag';
import { MapCredit } from '@/components/ui/MapCredit';
import { categories } from '@/content/categories';
import { maps } from '@/content/maps';
import type { CityPageContent } from '@/content/pages/types';
import type { Audience } from '@/lib/site';
import { Blocks } from '../Blocks';
import { CategoryTiles } from '../CategoryTiles';
import { PageHero } from '../PageHero';

/**
 * CityPage (both sites): a city and its rollout. A real OpenStreetMap render with its credit
 * inside the frame, the rollout and the seven categories as links. Dates are never shown.
 */
export function CityPage({ content, audience }: { content: CityPageContent; audience: Audience }) {
  const m = maps[content.map.key];
  return (
    <>
      <PageHero
        hero={content.hero}
        audience={audience}
        media={
          <figure className="relative overflow-hidden rounded-card-lg bg-night" style={{ aspectRatio: `${m.width} / ${m.height}` }}>
            {/* A pre-rendered static map (pnpm maps): next/image adds nothing in a static export */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.src} width={m.width} height={m.height} alt={content.map.alt} loading="eager" decoding="async" className="block size-full object-cover" />
            <Tag tone="night" className="absolute top-4 left-4 bg-night/80">
              {content.map.tag}
            </Tag>
            <MapCredit onNight className="absolute bottom-3 left-4" />
          </figure>
        }
      />
      <Blocks blocks={content.blocks} audience={audience} start="card" />
      <CategoryTiles title={content.categoriesTitle} slugs={categories.map((c) => c.slug)} audience={audience === 'business' ? 'business' : 'customer'} />
    </>
  );
}
