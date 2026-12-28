import type { FeaturePageContent } from '@/content/pages/types';
import type { Audience } from '@/lib/site';
import { Blocks } from '../Blocks';
import { DemoSlot } from '../DemoSlot';
import { PageHero } from '../PageHero';

/**
 * FeaturePage (both sites): one product feature, its demo beside the hero text, then blocks.
 * A night hero (used on the business site) is followed by a paper section, a paper hero by a white one.
 */
export function FeaturePage({ content, audience }: { content: FeaturePageContent; audience: Audience }) {
  const night = content.hero.tone === 'night';
  return (
    <>
      <PageHero hero={content.hero} audience={audience} media={<DemoSlot demo={content.heroDemo} />} />
      <Blocks blocks={content.blocks} audience={audience} start={night ? 'paper' : 'card'} />
    </>
  );
}
