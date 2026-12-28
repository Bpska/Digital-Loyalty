import type { IndustryPageContent } from './types';

/** /industries/clinics/ · IndustryPage (business). Title, H1 and description: reference/sitemap.csv. */
const page: IndustryPageContent = {
  template: 'industry',
  slug: 'clinics',
  meta: {
    title: 'Clinics software in Bhubaneswar | HeyLane Business',
    description: 'Help people find your clinic and reach your team. Explore relevant daily tools, local discovery and customer relationships.',
  },
  hero: {
    eyebrow: 'For clinics',
    h1: 'Help people find your clinic and reach your team',
    lead: 'Billing and a Lane Maps listing so people can find your clinic, with HeyLane Chat to reach your team.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
  },
  photo: { key: 'clinics', alt: 'A clean and professional clinic reception desk in Bhubaneswar', objectPosition: '55% 40%' },
  blocks: [
    {
      type: 'steps',
      title: 'A clinic day in three steps',
      items: [
        { title: 'Be discoverable', body: 'Your clinic and services on Lane Maps' },
        { title: 'Keep enquiries together', body: 'Visit and service questions in one inbox' },
        { title: 'See the business clearly', body: 'Billing and reports in one workspace' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'Simple reception billing',
      body: 'Generate consultation and clinic receipts smoothly at the front desk. Keep your daily financial summaries and receipts clear and accessible.',
      points: [
        'Billing and operational sales reports on every plan',
        'Direct patient enquiry chat from Lane Growth',
      ],
      demo: { key: 'billing' },
    },
    {
      type: 'split',
      id: 'industry',
      title: 'Local presence on Lane Maps',
      body: 'Make your clinic details, consultation hours and facility information easily discoverable to neighbourhood residents across Bhubaneswar.',
      points: [
        'Accurate discovery for nearby patients without paying for search ads',
        'Centralised front desk messaging to answer general visitor questions',
      ],
      demo: { key: 'industry-card', slug: 'clinics' },
      flip: true,
    },
    {
      type: 'cta',
      title: 'See it with your own clinic',
      body: 'Tell us about your clinic and we will plan the demo around the tools you need.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
  related: {
    title: 'Tools for other businesses',
    slugs: ['cafes', 'restaurants', 'accommodation', 'grocery-kirana', 'pharmacies', 'salons'],
  },
};

export default page;

