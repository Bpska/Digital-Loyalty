import type { CategoryPageContent } from './types';

/** /discover/salons/ · CategoryPage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: CategoryPageContent = {
  template: 'category',
  slug: 'salons',
  meta: {
    title: 'Salons in Bhubaneswar | HeyLane',
    description: 'Find your look. Find your people. Explore participating salons through Lane Maps, Lane Vibes and direct conversations.',
  },
  hero: {
    eyebrow: 'Men’s · Women’s · Unisex · Bhubaneswar',
    h1: 'Find your look. Find your people',
    lead: 'Explore participating men’s, women’s and unisex salons through Lane Maps, Lane Vibes and direct conversations.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'See how it works', href: '#how', audience: 'customer', variant: 'outline' },
    ],
  },
  photo: { key: 'salons-unisex', alt: 'A bright and modern salon in Bhubaneswar', objectPosition: '30% 40%' },
  blocks: [
    {
      type: 'split',
      id: 'chat',
      title: 'Ask about an open slot',
      body: 'Message the salon team directly in HeyLane Chat. Check stylist availability, ask about services or pricing, and get a quick reply before you walk in.',
      points: ['Chat with the salon before your visit', 'Your member pass shows in the thread once you have one'],
      demo: { key: 'chat-phone', slug: 'salons' },
    },
    {
      type: 'split',
      id: 'vibes',
      title: 'Recommendations from your circle',
      body: 'Lane Vibes highlights salon reviews from people you actually know. If none of your friends have tried a stylist yet, community reviews help you decide.',
      points: ['Every community review stays available', 'Rewards never depend on a positive review'],
      demo: { key: 'vibes-phone', slug: 'salons' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'How styling with HeyLane works',
      items: [
        { title: 'Find it on Lane Maps', body: 'Discover men’s, women’s and unisex salons across Bhubaneswar.' },
        { title: 'Ask your people', body: 'See where your circle goes, then chat with the salon about timing.' },
        { title: 'Become a regular', body: 'Points stay with each salon. Swap them for a member pass with perks (sample benefit: priority styling on peak days, labelled sample).' },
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
    slugs: ['cafes', 'restaurants', 'accommodation', 'grocery-kirana', 'pharmacies', 'clinics'],
  },
};

export default page;

