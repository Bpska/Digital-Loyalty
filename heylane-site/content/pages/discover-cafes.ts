import type { CategoryPageContent } from './types';

/** /discover/cafes/ · CategoryPage example (customer). Title, H1 and description: reference/sitemap.csv. */
const page: CategoryPageContent = {
  template: 'category',
  slug: 'cafes',
  meta: {
    title: 'Cafés in Bhubaneswar | HeyLane',
    description: 'Your coffee spot. Your kind of people. Explore participating cafés through Lane Maps, Lane Vibes and direct conversations.',
  },
  hero: {
    eyebrow: 'Cafés · Bhubaneswar',
    h1: 'Your coffee spot. Your kind of people',
    lead: 'Explore participating cafés through Lane Maps, Lane Vibes and direct conversations.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'See how it works', href: '#how', audience: 'customer', variant: 'outline' },
    ],
  },
  photo: { key: 'cafes', alt: 'Two friends talking over coffee in a sunlit café', objectPosition: '50% 35%' },
  blocks: [
    {
      type: 'split',
      id: 'chat',
      title: 'Ask before you go',
      body: 'Message a café from HeyLane Chat. Ask about a table, a quiet hour or what is on today, and read the answer in the same thread.',
      points: ['Chat with the café, not a stranger’s number', 'Your member pass shows in the thread once you have one'],
      demo: { key: 'chat-phone', slug: 'cafes' },
    },
    {
      type: 'split',
      id: 'vibes',
      title: 'Your circle first',
      body: 'Lane Vibes puts what your own contacts thought at the top. If nobody you know has been yet, you see the community reviews and can be the first in your circle.',
      points: ['Every community review stays available', 'Rewards never depend on a positive review'],
      demo: { key: 'vibes-phone', slug: 'cafes' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'From a quick look to a regular seat',
      items: [
        { title: 'Find it on Lane Maps', body: 'See the participating cafés around you on the map and open one.' },
        { title: 'Ask your people', body: 'See what your own contacts thought, then chat with the café.' },
        { title: 'Come back, get rewarded', body: 'Points stay with each café. Swap them for a member pass when you choose.' },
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
    slugs: ['restaurants', 'accommodation', 'grocery-kirana', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;
