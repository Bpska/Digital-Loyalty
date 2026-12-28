import type { HubPageContent } from './types';

/** /industries/ · HubPage example (business). Lines: docs/01-PRODUCT.md → The seven categories (business line). */
const page: HubPageContent = {
  template: 'hub',
  meta: {
    title: 'Software for your business type | HeyLane',
    description: 'Explore tools for cafés, restaurants, accommodation, grocery and kirana stores, pharmacies, clinics and salons.',
  },
  hero: {
    eyebrow: 'Industries',
    h1: 'Your business. Your way of working',
    lead: 'Billing, stock and customer tools that follow how your kind of business runs its day.',
    ctas: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' }],
  },
  photos: 'business',
  items: [
    { slug: 'cafes', title: 'Cafés', line: 'From the first coffee to a familiar face', href: '/industries/cafes/' },
    { slug: 'restaurants', title: 'Restaurants', line: 'Keep service moving. Keep guests coming back', href: '/industries/restaurants/' },
    { slug: 'accommodation', title: 'Accommodation', line: 'One place for the stay. More reasons to return', href: '/industries/accommodation/' },
    { slug: 'grocery-kirana', title: 'Grocery & Kirana', line: 'Everyday shopping. Lasting relationships', href: '/industries/grocery-kirana/' },
    { slug: 'pharmacies', title: 'Pharmacies', line: 'Keep your pharmacy organised and connected', href: '/industries/pharmacies/' },
    { slug: 'clinics', title: 'Clinics', line: 'Help people find your clinic and reach your team', href: '/industries/clinics/' },
    { slug: 'salons', title: 'Salons', line: 'Make a great first visit the start of many', href: '/industries/salons/' },
  ],
  blocks: [
    {
      type: 'split',
      id: 'billing',
      title: 'Every industry starts at the counter',
      body: 'Billing and stock are the same everywhere, so every plan includes them. The industry tools sit on top, and each bill quietly builds a regular.',
      points: ['Billing and POS on every plan', 'Inventory and sales reports on every plan', 'Tools for your industry on every plan'],
      demo: { key: 'billing' },
    },
  ],
};

export default page;
