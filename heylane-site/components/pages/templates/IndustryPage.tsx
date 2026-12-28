import { IndustryFrame } from '@/components/business/IndustryFrame';
import type { IndustryPageContent } from '@/content/pages/types';
import { Blocks } from '../Blocks';
import { CategoryTiles } from '../CategoryTiles';
import { PageHero } from '../PageHero';

/**
 * IndustryPage (business): /industries/<industry>/. Text hero, then the industry's photo with its
 * product UI card (the same frame as the homepage tabs), then blocks (the three-step workflow and the
 * billing demo in the example), then links to the other industries.
 */
export function IndustryPage({ content }: { content: IndustryPageContent }) {
  const { photo } = content;
  return (
    <>
      <PageHero hero={content.hero} audience="business" tight />
      <section aria-label="Industry example" className="bg-paper pb-20 md:pb-28">
        <div className="container-hl">
          <IndustryFrame slug={content.slug} photo={photo.key} objectPosition={photo.objectPosition} alt={photo.alt} className="md:bg-card" />
        </div>
      </section>
      <Blocks blocks={content.blocks} audience="business" start="card" />
      <CategoryTiles title={content.related.title} slugs={content.related.slugs} audience="business" />
    </>
  );
}
