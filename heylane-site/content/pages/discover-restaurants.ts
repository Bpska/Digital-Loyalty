import type { CategoryPageContent } from './types';

/** /discover/restaurants/ · CategoryPage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: CategoryPageContent = {
  template: 'category',
  slug: 'restaurants',
  meta: {
    title: 'Restaurants in Bhubaneswar | HeyLane',
    description: 'Good food, with people who get you. Explore participating restaurants through Lane Maps, Lane Vibes and direct conversations.',
  },
  hero: {
    eyebrow: 'Restaurants · Bhubaneswar',
    h1: 'Good food, with people who get you',
    lead: 'Explore participating restaurants through Lane Maps, Lane Vibes and direct conversations.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'See how it works', href: '#how', audience: 'customer', variant: 'outline' },
    ],
  },
  photo: { key: 'restaurants', alt: 'People sharing a meal together at a restaurant table', objectPosition: '60% 38%' },
  blocks: [
    {
      type: 'split',
      id: 'chat',
      title: 'Ask before you go',
      body: 'Message a restaurant from HeyLane Chat. Ask about a table for four tonight or what is on the menu, and hear back in the same thread.',
      points: ['Chat directly with the restaurant team', 'Your member pass shows in the thread once you have one'],
      demo: { key: 'chat-phone', slug: 'restaurants' },
    },
    {
      type: 'split',
      id: 'vibes',
      title: 'Your circle first',
      body: 'Lane Vibes puts recommendations from people you actually know right at the top. If nobody in your circle has been yet, read community reviews and be the first.',
      points: ['Every community review stays available', 'Rewards never depend on a positive review'],
      demo: { key: 'vibes-phone', slug: 'restaurants' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'From your first dinner to a regular table',
      items: [
        { title: 'Find it on Lane Maps', body: 'See participating restaurants around you on the map and open one.' },
        { title: 'Ask your people', body: 'See what your own contacts thought, then chat with the restaurant.' },
        { title: 'Come back, get rewarded', body: 'Points stay with each restaurant. Swap them for a member pass when you choose.' },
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
    slugs: ['cafes', 'accommodation', 'grocery-kirana', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;

