import { Photo } from '@/components/ui/Photo';
import type { CategoryPageContent } from '@/content/pages/types';
import { Blocks } from '../Blocks';
import { CategoryTiles } from '../CategoryTiles';
import { PageHero } from '../PageHero';

/**
 * CategoryPage (customer): /discover/<category>/. Hero with the category photo, then blocks (a
 * chat demo and a Lane Vibes demo in the example), then links to the other categories.
 */
export function CategoryPage({ content }: { content: CategoryPageContent }) {
  const { photo } = content;
  return (
    <>
      <PageHero
        hero={content.hero}
        audience="customer"
        media={
          <Photo
            k={photo.key}
            alt={photo.alt}
            objectPosition={photo.objectPosition}
            sizes="(min-width: 960px) 640px, calc(100vw - 40px)"
            priority
            className="aspect-[4/3] rounded-card-lg bg-card"
          />
        }
      />
      <Blocks blocks={content.blocks} audience="customer" start="card" />
      <CategoryTiles title={content.related.title} slugs={content.related.slugs} audience="customer" />
    </>
  );
}
