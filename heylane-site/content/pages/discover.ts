import type { HubPageContent } from './types';

/** /discover/ · HubPage example (customer). Lines: docs/01-PRODUCT.md → The seven categories. */
const page: HubPageContent = {
  template: 'hub',
  meta: {
    title: 'Discover your neighbourhood | HeyLane',
    description: 'Explore cafés, restaurants, accommodation, grocery shops, pharmacies, clinics and salons in one connected ecosystem.',
  },
  hero: {
    eyebrow: 'Discover',
    h1: 'Everyday places. New possibilities',
    lead: 'Your morning coffee, your barber, a weekend stay and the late-night pharmacy run, all in one app.',
    ctas: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' }],
  },
  photos: 'people',
  items: [
    { slug: 'cafes', title: 'Cafés', line: 'Your coffee spot. Your kind of people', href: '/discover/cafes/' },
    { slug: 'restaurants', title: 'Restaurants', line: 'Good food, with people who get you', href: '/discover/restaurants/' },
    { slug: 'accommodation', title: 'Accommodation', line: 'Find a stay that feels right', href: '/discover/accommodation/' },
    { slug: 'grocery-kirana', title: 'Grocery & Kirana', line: 'Everyday essentials. Familiar faces', href: '/discover/grocery-kirana/' },
    { slug: 'pharmacies', title: 'Pharmacies', line: 'Know your local pharmacy before you go', href: '/discover/pharmacies/' },
    { slug: 'clinics', title: 'Clinics', line: 'Find a clinic. Start a conversation', href: '/discover/clinics/' },
    { slug: 'salons', title: 'Salons', line: 'Find your look. Find your people', href: '/discover/salons/' },
  ],
  blocks: [
    {
      type: 'split',
      id: 'vibes',
      title: 'Look before you go',
      body: 'Every place shows what your own contacts thought first. The community reviews are one tap away, and you can chat with the place before you visit.',
      points: ['Your circle first, everyone else too', 'Chat with a place from the same app'],
      demo: { key: 'vibes-phone' },
    },
  ],
};

export default page;
