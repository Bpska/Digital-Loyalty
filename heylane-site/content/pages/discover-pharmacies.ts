import type { CategoryPageContent } from './types';

/** /discover/pharmacies/ · CategoryPage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: CategoryPageContent = {
  template: 'category',
  slug: 'pharmacies',
  meta: {
    title: 'Pharmacies in Bhubaneswar | HeyLane',
    description: 'Know the local pharmacy before you visit. Explore participating pharmacies through Lane Maps, Lane Vibes and direct conversations.',
  },
  hero: {
    eyebrow: 'Pharmacies · Bhubaneswar',
    h1: 'Know the local pharmacy before you visit',
    lead: 'Explore participating pharmacies through Lane Maps, Lane Vibes and direct conversations.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'See how it works', href: '#how', audience: 'customer', variant: 'outline' },
    ],
  },
  photo: { key: 'pharmacies', alt: 'A clean and well-organised community pharmacy in Bhubaneswar', objectPosition: '50% 35%' },
  blocks: [
    {
      type: 'split',
      id: 'chat',
      title: 'Ask before you make the trip',
      body: 'Reach out to your local pharmacy team in HeyLane Chat. Check whether wellness items are currently in stock or clarify store hours before you head out.',
      points: ['Direct conversation with the pharmacy staff', 'Offers available only where the pharmacy permits'],
      demo: { key: 'chat-phone', slug: 'pharmacies' },
    },
    {
      type: 'split',
      id: 'vibes',
      title: 'Familiar feedback from your circle',
      body: 'Lane Vibes lets you see what your own contacts thought of local pharmacies first. Helpful community feedback is always open to read.',
      points: ['Every community review stays available', 'Rewards never depend on a positive review'],
      demo: { key: 'vibes-phone', slug: 'pharmacies' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'Visiting your local pharmacy',
      items: [
        { title: 'Find it on Lane Maps', body: 'Discover participating neighbourhood pharmacies across Bhubaneswar.' },
        { title: 'Message the team', body: 'Ask a quick question about opening hours or stock in HeyLane Chat.' },
        { title: 'Earn points where permitted', body: 'Collect points and member passes where the pharmacy permits.' },
      ],
    },
    {
      type: 'cta',
      title: 'Be one of the first regulars',
      body: 'HeyLane is launching in Bhubaneswar. Leave your email and join the early access list.',
      links: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'gold' }],
    },
  ],
  related: {
    title: 'More places in your neighbourhood',
    slugs: ['cafes', 'restaurants', 'accommodation', 'grocery-kirana', 'clinics', 'salons'],
  },
};

export default page;

