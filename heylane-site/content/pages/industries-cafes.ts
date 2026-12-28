import type { IndustryPageContent } from './types';

/** /industries/cafes/ · IndustryPage example (business). Title, H1 and description: reference/sitemap.csv. */
const page: IndustryPageContent = {
  template: 'industry',
  slug: 'cafes',
  meta: {
    title: 'Cafés software in Bhubaneswar | HeyLane Business',
    description: 'From the first coffee to a familiar face. Explore relevant daily tools, local discovery and customer relationships.',
  },
  hero: {
    eyebrow: 'For cafés',
    h1: 'From the first coffee to a familiar face',
    lead: 'Billing at the counter, a record of your regulars and local offers, all in one place.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
  },
  photo: { key: 'cafes', alt: 'Two friends talking over coffee in a sunlit café', objectPosition: '50% 30%' },
  blocks: [
    {
      type: 'steps',
      title: 'A café day in three steps',
      items: [
        { title: 'Take the order', body: 'Counter orders and billing in one place' },
        { title: 'Know your regulars', body: 'Customer profiles and purchase history' },
        { title: 'Give a reason to return', body: 'Points, member benefits and local offers' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'It starts with billing',
      body: 'Every café needs a counter that runs. Bill the order, and the visit is already counted towards a regular.',
      points: ['Billing and POS, inventory and sales reports on every plan', 'Tools for your industry on every plan'],
      demo: { key: 'billing' },
    },
    {
      type: 'cta',
      title: 'See it with your own menu',
      body: 'Tell us about your café and we will plan the demo around the tools you need.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
  related: {
    title: 'Tools for other businesses',
    slugs: ['restaurants', 'accommodation', 'grocery-kirana', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;
