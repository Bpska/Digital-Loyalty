import type { CityPageContent } from './types';

/**
 * /locations/bhubaneswar/ · CityPage (business). Title, H1 and description: reference/sitemap.csv.
 * Built for Bhubaneswar local businesses: cafés, restaurants, stays, kirana stores, pharmacies, clinics and salons.
 */
const page: CityPageContent = {
  template: 'city',
  meta: {
    title: 'Business software in Bhubaneswar, Odisha | HeyLane',
    description: 'HeyLane starts with local businesses in Bhubaneswar, with an Odisha expansion planned within one year.',
  },
  hero: {
    eyebrow: 'HeyLane in Bhubaneswar',
    h1: 'Local businesses. Stronger neighbourhoods',
    lead: 'HeyLane starts with local businesses in Bhubaneswar, with an Odisha expansion planned within one year.',
    ctas: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' }],
  },
  map: { key: 'bhubaneswar-dark', tag: 'Illustrative', alt: 'Map of Bhubaneswar commercial districts' },
  categoriesTitle: 'Seven industries, one business platform',
  blocks: [
    {
      type: 'rollout',
      title: 'Rollout plan',
      lead: 'We are launching HeyLane with independent businesses in our home city of Bhubaneswar first, expanding across Odisha within one year.',
      steps: [
        { when: 'Now', where: 'Bhubaneswar' },
        { when: 'Within one year', where: 'Across Odisha' },
        { when: 'Next', where: 'Other Indian states' },
      ],
    },
    {
      type: 'split',
      id: 'billing',
      title: 'Designed for Bhubaneswar counters',
      body: 'Whether you run a café in Saheed Nagar, a clinic in Patia or a kirana store in Khandagiri, HeyLane brings billing, stock and neighbourhood loyalty together in one simple tool.',
      points: [
        'Billing, inventory and sales reports on every plan',
        'Direct customer conversations and member passes from Lane Growth',
      ],
      demo: { key: 'billing' },
    },
    {
      type: 'cta',
      title: 'Be one of the first businesses on the lane',
      body: 'Book a demo today to see how HeyLane fits your counter and your customers.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;

