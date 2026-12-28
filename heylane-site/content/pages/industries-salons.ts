import type { IndustryPageContent } from './types';

/** /industries/salons/ · IndustryPage (business). Title, H1 and description: reference/sitemap.csv. */
const page: IndustryPageContent = {
  template: 'industry',
  slug: 'salons',
  meta: {
    title: 'Salons software in Bhubaneswar | HeyLane Business',
    description: 'Make a great first visit the start of many. Explore relevant daily tools, local discovery and customer relationships.',
  },
  hero: {
    eyebrow: 'For salons · Men’s · Women’s · Unisex',
    h1: 'Make a great first visit the start of many',
    lead: 'Bill services and products, recognise returning customers and give a first visit a reason to become a regular.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
  },
  photo: { key: 'salons-men', alt: 'A stylish barber and hair salon workspace in Bhubaneswar', objectPosition: '30% 40%' },
  blocks: [
    {
      type: 'steps',
      title: 'A salon day in three steps',
      items: [
        { title: 'Be found locally', body: 'Your salon and services on Lane Maps' },
        { title: 'Connect with clients', body: 'Enquiries, history and billing together' },
        { title: 'Make regulars feel recognised', body: 'Points that turn into your member pass' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'Fast checkout at the front desk',
      body: 'Bill services and retail products quickly. Every bill counts customer visits, so your front desk knows who is returning and when to acknowledge regulars.',
      points: [
        'Quick service billing and daily sales reports on every plan',
        'Customer profiles and visit history on Lane Growth and Pro',
      ],
      demo: { key: 'billing' },
    },
    {
      type: 'split',
      id: 'industry',
      title: 'Tailored for styling professionals',
      body: 'Answer client questions about styling services and open slots in HeyLane Chat, while building member passes that keep clients coming back.',
      points: [
        'Direct chat with clients from the salon dashboard',
        'Customisable points and member passes to reward loyalty',
      ],
      demo: { key: 'industry-card', slug: 'salons' },
      flip: true,
    },
    {
      type: 'cta',
      title: 'See it with your own salon services',
      body: 'Tell us about your salon and we will plan the demo around the tools you need.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
  related: {
    title: 'Tools for other businesses',
    slugs: ['cafes', 'restaurants', 'accommodation', 'grocery-kirana', 'pharmacies', 'clinics'],
  },
};

export default page;

