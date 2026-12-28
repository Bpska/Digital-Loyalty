import type { FeaturePageContent } from './types';

/** /lane-vibes/ · FeaturePage example (customer). Facts: docs/01-PRODUCT.md → Lane Vibes. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Lane Vibes | Familiar opinions, better local choices',
    description: 'Discover businesses through contacts-first vibe ratings, with all community reviews available too.',
  },
  hero: {
    eyebrow: 'Lane Vibes',
    h1: 'Familiar opinions. Your kind of place',
    lead: 'See what your own contacts thought first. Every community review is still there when you want it.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'Explore places', href: '/discover/', audience: 'customer', variant: 'outline' },
    ],
  },
  heroDemo: { key: 'vibes-phone' },
  blocks: [
    {
      type: 'cards',
      title: 'Strangers give stars. Friends give reasons',
      lead: 'A star average comes from people you will never meet. A friend tells you which table is quiet and which dish to order.',
      items: [
        { title: 'Your circle first', body: 'Opinions from your own contacts come first, with the reason they gave.' },
        { title: 'Everyone else, one tap away', body: 'All community reviews stay available. Nothing is hidden behind your circle.' },
        { title: 'Be the first in your circle', body: 'If nobody you know has been, you see the community reviews and can go first.' },
      ],
    },
    {
      type: 'split',
      id: 'honest',
      title: 'An honest vibe, never a bought one',
      body: 'Rewards are never conditional on a positive review, and there is no percentage match score. A vibe is what someone you know thought, in their words.',
      points: ['No match scores', 'Rewards never depend on what you write'],
      demo: { key: 'chat-phone' },
      flip: true,
    },
    {
      type: 'cta',
      title: 'Find your kind of place',
      body: 'Lane Vibes launches with HeyLane in Bhubaneswar. Sample reviews on this site are illustrative.',
      links: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'gold' }],
    },
  ],
};

export default page;
