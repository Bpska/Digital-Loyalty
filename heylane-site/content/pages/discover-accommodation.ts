import type { CategoryPageContent } from './types';

/** /discover/accommodation/ · CategoryPage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: CategoryPageContent = {
  template: 'category',
  slug: 'accommodation',
  meta: {
    title: 'Accommodation in Bhubaneswar | HeyLane',
    description: 'Find a stay that feels right. Explore participating accommodation through Lane Maps, Lane Vibes and direct conversations.',
  },
  hero: {
    eyebrow: 'Hotels · Guest houses · Homestays · Bhubaneswar',
    h1: 'Find a stay that feels right',
    lead: 'Explore participating hotels, guest houses and homestays through Lane Maps, Lane Vibes and direct conversations.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'See how it works', href: '#how', audience: 'customer', variant: 'outline' },
    ],
  },
  photo: { key: 'stays-hotel', alt: 'A welcoming hotel lobby and reception in Bhubaneswar', objectPosition: '50% 55%' },
  blocks: [
    {
      type: 'split',
      id: 'chat',
      title: 'Message your host directly',
      body: 'Reach out from HeyLane Chat before you arrive. Ask about check-in timing, a quiet room or local advice, and hear directly from the team running the stay.',
      points: ['Chat with the stay host or front desk directly', 'Your member pass shows in the thread once you have one'],
      demo: { key: 'chat-phone', slug: 'accommodation' },
    },
    {
      type: 'split',
      id: 'vibes',
      title: 'Trusted opinions from your contacts',
      body: 'Lane Vibes highlights reviews from people you actually know. If your contacts haven’t stayed yet, explore community experiences.',
      points: ['Every community review stays available', 'Rewards never depend on a positive review'],
      demo: { key: 'vibes-phone', slug: 'accommodation' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'How staying with HeyLane works',
      items: [
        { title: 'Find a stay on Lane Maps', body: 'Discover local hotels, guest houses and homestays across Bhubaneswar.' },
        { title: 'Ask your host', body: 'Clarify details directly in HeyLane Chat with the team running the stay.' },
        { title: 'Return for member benefits', body: 'Points stay with each property. Redeem them for member benefits the stay sets.' },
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
    slugs: ['cafes', 'restaurants', 'grocery-kirana', 'pharmacies', 'clinics', 'salons'],
  },
};

export default page;

