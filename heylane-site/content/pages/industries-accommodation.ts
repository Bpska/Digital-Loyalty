import type { IndustryPageContent } from './types';

/** /industries/accommodation/ · IndustryPage (business). Title, H1 and description: reference/sitemap.csv. */
const page: IndustryPageContent = {
  template: 'industry',
  slug: 'accommodation',
  meta: {
    title: 'Accommodation software in Bhubaneswar | HeyLane Business',
    description: 'One place for the stay. More reasons to return. Explore relevant daily tools, local discovery and customer relationships.',
  },
  hero: {
    eyebrow: 'Hotels · Guest houses · Homestays',
    h1: 'One place for the stay. More reasons to return',
    lead: 'Billing, reservations and guest profiles for your hotel, guest house or homestay.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
  },
  photo: { key: 'stays-hotel', alt: 'A clean and welcoming reception area at a boutique hotel in Bhubaneswar', objectPosition: '50% 55%' },
  blocks: [
    {
      type: 'steps',
      title: 'Managing your property in three steps',
      items: [
        { title: 'Choose your property type', body: 'Select hotel, guest house or homestay at registration' },
        { title: 'Manage the stay', body: 'Reservations, billing and sales reports in one system' },
        { title: 'Build the guest relationship', body: 'Guest history, HeyLane Chat and member benefits' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'Front desk billing that runs smoothly',
      body: 'Clear check-in and checkout billing keeps operations simple. Every bill connects to guest history, turning one-time visitors into familiar guests.',
      points: [
        'Reservation records, billing and sales reports on every plan',
        'HeyLane Chat and loyalty programme included from Lane Growth',
      ],
      demo: { key: 'billing' },
    },
    {
      type: 'split',
      id: 'industry',
      title: 'Made for stays of every size',
      body: 'Tailored for independent hotels, guest houses and homestays across Bhubaneswar. Keep guest preferences organised without complicated software.',
      points: [
        'Room-based billing and daily revenue tracking',
        'Direct chat with guests before arrival and during their stay',
      ],
      demo: { key: 'industry-card', slug: 'accommodation' },
      flip: true,
    },
    {
      type: 'cta',
      title: 'See it with your own rooms',
      body: 'Tell us about your property and we will plan the demo around the tools you need.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
  related: {
    title: 'Tools for other businesses',
    slugs: ['cafes', 'restaurants', 'grocery-kirana', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;

