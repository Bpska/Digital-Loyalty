import type { AboutPageContent } from './types';

/**
 * /about/ · AboutPage example (business site). Facts: docs/01-PRODUCT.md. No team, funding, user or
 * customer claims: none are confirmed. TODO(owner): founder story and team, if wanted.
 */
const page: AboutPageContent = {
  template: 'about',
  meta: {
    title: 'About HeyLane | Local businesses, stronger neighbourhoods',
    description: 'HeyLane connects local discovery, business operations and customer relationships in one neighbourhood ecosystem.',
  },
  hero: {
    eyebrow: 'About HeyLane',
    h1: 'Local businesses. Stronger neighbourhoods',
    lead: 'HeyLane is a neighbourhood super-app from Logisaar Technologies Pvt Ltd, starting in Bhubaneswar, Odisha.',
    ctas: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'emerald' }],
  },
  blocks: [
    {
      type: 'cards',
      title: 'One app, three jobs',
      lead: 'People find places they trust. Businesses run their day. Regulars get recognised.',
      columns: 3,
      items: [
        { title: 'Discover', body: 'Lane Maps shows participating places nearby, and Lane Vibes puts opinions from people you know first.' },
        { title: 'Run', body: 'Billing and POS, inventory, sales reports and tools for your industry, on every plan.' },
        { title: 'Return', body: 'HeyLane Chat, points and member passes keep the conversation and the loyalty in one product.' },
      ],
    },
    { type: 'section', name: 'blue-ocean' },
    {
      type: 'split',
      id: 'billing',
      title: 'It starts with billing',
      body: 'Every shop needs a counter that runs. HeyLane starts there, and every bill quietly builds a regular.',
      demo: { key: 'billing' },
    },
    {
      type: 'cards',
      title: 'How we write about HeyLane',
      lead: 'Some things on this website are still planned, and we say so.',
      columns: 3,
      items: [
        { title: 'Planned is planned', body: 'Rides, Wallet and safety tools are marked coming soon until they are live.' },
        { title: 'Samples are labelled', body: 'Reviews, bills and balances shown here are illustrations, and say so inside the picture.' },
        { title: 'Points are yours to design', body: 'Each business sets its own points, benefit, validity and minimum bill. Customers choose when to start a pass.' },
      ],
    },
    {
      type: 'rollout',
      title: 'Starting here',
      lead: 'We are building HeyLane with the businesses of our own city first. No launch dates are confirmed.',
      steps: [
        { when: 'Now', where: 'Bhubaneswar' },
        { when: 'Within one year', where: 'Across Odisha' },
        { when: 'Next', where: 'Other Indian states' },
      ],
    },
    {
      type: 'cta',
      title: 'Be one of the first businesses on the lane',
      body: 'We are onboarding businesses in Bhubaneswar first.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;
