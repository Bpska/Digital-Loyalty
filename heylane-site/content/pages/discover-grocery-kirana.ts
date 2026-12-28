import type { CategoryPageContent } from './types';

/** /discover/grocery-kirana/ · CategoryPage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: CategoryPageContent = {
  template: 'category',
  slug: 'grocery-kirana',
  meta: {
    title: 'Grocery & Kirana in Bhubaneswar | HeyLane',
    description: 'Everyday essentials. Familiar faces. Explore participating grocery & kirana through Lane Maps, Lane Vibes and direct conversations.',
  },
  hero: {
    eyebrow: 'Grocery & Kirana · Bhubaneswar',
    h1: 'Everyday essentials. Familiar faces',
    lead: 'Explore participating grocery & kirana stores through Lane Maps, Lane Vibes and direct conversations.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'See how it works', href: '#how', audience: 'customer', variant: 'outline' },
    ],
  },
  photo: { key: 'grocery-kirana', alt: 'Fresh produce and stocked shelves at a neighbourhood grocery store', objectPosition: '55% 35%' },
  blocks: [
    {
      type: 'split',
      id: 'chat',
      title: 'Ask before you walk over',
      body: 'Message your neighbourhood shop in HeyLane Chat. Ask if a specific item is in stock, plan your next shop with a quick preorder, and pick it up without waiting.',
      points: ['Direct messages with your regular storekeeper', 'Your member pass shows in the thread once you have one'],
      demo: { key: 'chat-phone', slug: 'grocery-kirana' },
    },
    {
      type: 'split',
      id: 'vibes',
      title: 'Recommended by your neighbourhood',
      body: 'Lane Vibes prioritises opinions from people in your contact list. Read where your friends shop for quality essentials and share your own experiences.',
      points: ['Every community review stays available', 'Rewards never depend on a positive review'],
      demo: { key: 'vibes-phone', slug: 'grocery-kirana' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'Everyday shopping on HeyLane',
      items: [
        { title: 'Find it on Lane Maps', body: 'Locate participating kirana and grocery stores nearby on the map.' },
        { title: 'Ask your regular shop', body: 'Check item availability or leave a preorder note via HeyLane Chat.' },
        { title: 'Come back, get rewarded', body: 'Points stay with each shop. Swap them for a member pass when you choose.' },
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
    slugs: ['cafes', 'restaurants', 'accommodation', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;

