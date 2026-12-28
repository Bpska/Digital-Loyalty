import type { AboutPageContent } from '@/content/pages/types';
import type { Audience } from '@/lib/site';
import { Blocks } from '../Blocks';
import { PageHero } from '../PageHero';

/** AboutPage (both sites): who builds HeyLane and what it does, as a text hero and blocks. No team or customer claims. */
export function AboutPage({ content, audience }: { content: AboutPageContent; audience: Audience }) {
  return (
    <>
      <PageHero hero={content.hero} audience={audience} />
      <Blocks blocks={content.blocks} audience={audience} start="card" />
    </>
  );
}
