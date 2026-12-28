import type { CityPageContent } from './types';

/**
 * /bhubaneswar/ · CityPage example (customer). Also the pattern for /locations/bhubaneswar/ (business).
 * Rollout: docs/01-PRODUCT.md (Bhubaneswar now, Odisha within one year, other states next; no dates).
 */
const page: CityPageContent = {
  template: 'city',
  meta: {
    title: 'HeyLane in Bhubaneswar, Odisha, India',
    description: 'A connected local ecosystem for Bhubaneswar: discover businesses, rewards, membership programmes and familiar opinions.',
  },
  hero: {
    eyebrow: 'Launching in Bhubaneswar',
    h1: 'Local businesses. Stronger neighbourhoods',
    lead: 'HeyLane starts in the city it is built in: discover local places, hear from people you know and keep your regular places rewarding.',
    ctas: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' }],
  },
  map: { key: 'bhubaneswar-dark', tag: 'Illustrative', alt: 'A map of central Bhubaneswar' },
  categoriesTitle: 'Seven kinds of places, one app',
  blocks: [
    {
      type: 'rollout',
      title: 'Starting here',
      lead: 'We are building HeyLane with the businesses of our own city first, then taking it across Odisha. No launch dates are confirmed.',
      steps: [
        { when: 'Now', where: 'Bhubaneswar' },
        { when: 'Within one year', where: 'Across Odisha' },
        { when: 'Next', where: 'Other Indian states' },
      ],
    },
    {
      type: 'split',
      id: 'chat',
      title: 'Talk to a place before you visit',
      body: 'Open a place on Lane Maps and message it from HeyLane Chat. Ask about a table, an opening hour or a service, and keep the answer in one thread.',
      demo: { key: 'chat-phone' },
    },
  ],
};

export default page;
