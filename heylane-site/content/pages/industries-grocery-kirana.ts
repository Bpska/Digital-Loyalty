import type { IndustryPageContent } from './types';

/** /industries/grocery-kirana/ · IndustryPage (business). Title, H1 and description: reference/sitemap.csv. */
const page: IndustryPageContent = {
  template: 'industry',
  slug: 'grocery-kirana',
  meta: {
    title: 'Grocery & Kirana software in Bhubaneswar | HeyLane Business',
    description: 'Everyday shopping. Lasting customer relationships. Explore relevant daily tools, local discovery and customer relationships.',
  },
  hero: {
    eyebrow: 'For grocery & kirana',
    h1: 'Everyday shopping. Lasting customer relationships',
    lead: 'Billing, stock and preorders for your shop, with accounts for the customers who shop with you every week.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
  },
  photo: { key: 'grocery-kirana', alt: 'A tidy and fully stocked neighbourhood grocery store in Bhubaneswar', objectPosition: '55% 35%' },
  blocks: [
    {
      type: 'steps',
      title: 'A grocery day in three steps',
      items: [
        { title: 'Take preorders', body: 'Customers plan their next shop with you' },
        { title: 'Manage the shop', body: 'Billing, inventory, accounts and reports' },
        { title: 'Reward the next visit', body: 'A loyalty programme for your neighbourhood' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'Counter billing at high speed',
      body: 'Keep long lines moving with snappy counter billing. Every bill quietly builds purchase history, helping you recognise frequent shoppers.',
      points: [
        'Billing, inventory, accounts and reports on every plan',
        'Customer preorder messages via HeyLane Chat from Lane Growth',
      ],
      demo: { key: 'billing' },
    },
    {
      type: 'split',
      id: 'industry',
      title: 'Stock, bills and accounts together',
      body: 'Track essential stock, monitor low inventory and keep daily shop accounts organised in one simple desktop screen.',
      points: [
        'Real-time stock adjustments as bills are printed',
        'Neighbourhood loyalty points that bring customers back to your shop',
      ],
      demo: { key: 'industry-card', slug: 'grocery-kirana' },
      flip: true,
    },
    {
      type: 'cta',
      title: 'See it with your own shop',
      body: 'Tell us about your grocery store and we will plan the demo around the tools you need.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
  related: {
    title: 'Tools for other businesses',
    slugs: ['cafes', 'restaurants', 'accommodation', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;

