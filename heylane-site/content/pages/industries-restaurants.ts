import type { IndustryPageContent } from './types';

/** /industries/restaurants/ · IndustryPage (business). Title, H1 and description: reference/sitemap.csv. */
const page: IndustryPageContent = {
  template: 'industry',
  slug: 'restaurants',
  meta: {
    title: 'Restaurants software in Bhubaneswar | HeyLane Business',
    description: 'Keep service moving. Keep guests coming back. Explore relevant daily tools, local discovery and customer relationships.',
  },
  hero: {
    eyebrow: 'For restaurants',
    h1: 'Keep service moving. Keep guests coming back',
    lead: 'Bill every order, recognise returning guests and bring them back with local offers.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
  },
  photo: { key: 'restaurants', alt: 'A busy, welcoming dining room in Bhubaneswar', objectPosition: '60% 38%' },
  blocks: [
    {
      type: 'steps',
      title: 'A restaurant day in three steps',
      items: [
        { title: 'Run the day', body: 'Billing, inventory and sales reports' },
        { title: 'Stay in touch', body: 'Answer guests in HeyLane Chat' },
        { title: 'Bring back familiar faces', body: 'Offers and member passes on your terms' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'Built around the counter',
      body: 'Fast billing keeps the dining room flowing. Every bill records customer visits quietly in the background, preparing the next regular without slowing service down.',
      points: [
        'Billing, inventory and restaurant tools on every plan',
        'HeyLane Chat and loyalty programme included from Lane Growth',
      ],
      demo: { key: 'billing' },
    },
    {
      type: 'split',
      id: 'industry',
      title: 'Tools made for dining',
      body: 'Manage menu items, track ingredient stock and review daily sales totals across lunch and dinner shifts in one clear view.',
      points: [
        'Quick bill generation and daily sales summaries',
        'Customer profiles and visit counts on Lane Growth and Pro',
      ],
      demo: { key: 'industry-card', slug: 'restaurants' },
      flip: true,
    },
    {
      type: 'cta',
      title: 'See it with your own menu',
      body: 'Tell us about your restaurant and we will plan the demo around the tools you need.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
  related: {
    title: 'Tools for other businesses',
    slugs: ['cafes', 'accommodation', 'grocery-kirana', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;

