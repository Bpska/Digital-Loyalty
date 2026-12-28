import type { IndustryPageContent } from './types';

/** /industries/pharmacies/ · IndustryPage (business). Title, H1 and description: reference/sitemap.csv. */
const page: IndustryPageContent = {
  template: 'industry',
  slug: 'pharmacies',
  meta: {
    title: 'Pharmacies software in Bhubaneswar | HeyLane Business',
    description: 'Keep your pharmacy organised and connected. Explore relevant daily tools, local discovery and customer relationships.',
  },
  hero: {
    eyebrow: 'For pharmacies',
    h1: 'Keep your pharmacy organised and connected',
    lead: 'Billing and stock in one place, so your counter stays organised and people can find your pharmacy.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
  },
  photo: { key: 'pharmacies', alt: 'A pharmacist attending a customer at a clean community pharmacy counter', objectPosition: '50% 35%' },
  blocks: [
    {
      type: 'steps',
      title: 'A pharmacy day in three steps',
      items: [
        { title: 'Run the counter', body: 'Billing, stock and sales reports' },
        { title: 'Answer enquiries', body: 'Customers ask your team inside HeyLane Chat' },
        { title: 'Build familiarity', body: 'Customer history and permitted offers' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'Reliable counter management',
      body: 'Keep customer checkout smooth with accurate billing and clear sales records. Record customer transactions reliably and maintain clean daily closing numbers.',
      points: [
        'Billing, stock management and daily sales reports on every plan',
        'Direct customer communication in HeyLane Chat on Lane Growth',
      ],
      demo: { key: 'billing' },
    },
    {
      type: 'split',
      id: 'industry',
      title: 'Stay connected with your neighbourhood',
      body: 'Answer questions about product availability or store timings directly in HeyLane Chat, reducing phone tag and keeping conversations organised.',
      points: [
        'Organised enquiries in one inbox',
        'Customer history and permitted promotional offers where applicable',
      ],
      demo: { key: 'industry-card', slug: 'pharmacies' },
      flip: true,
    },
    {
      type: 'cta',
      title: 'See it with your own pharmacy',
      body: 'Tell us about your pharmacy and we will plan the demo around the tools you need.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
  related: {
    title: 'Tools for other businesses',
    slugs: ['cafes', 'restaurants', 'accommodation', 'grocery-kirana', 'clinics', 'salons'],
  },
};

export default page;

