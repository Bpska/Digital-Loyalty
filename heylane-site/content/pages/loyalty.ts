import type { FeaturePageContent } from './types';

/** /loyalty/ · FeaturePage (business). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Customer loyalty, rewards & memberships | HeyLane Business',
    description: 'Create business-specific points, rewards and time-limited member passes with your own benefits and minimum-bill conditions.',
  },
  hero: {
    eyebrow: 'Loyalty & Memberships',
    h1: 'A visit is good. A return is better',
    lead: 'Create business-specific points, rewards and time-limited member passes with your own benefits and minimum-bill conditions.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' },
      { label: 'See plans', href: '/pricing/', audience: 'business', variant: 'outline' },
    ],
    tone: 'night',
  },
  heroDemo: { key: 'business-chat' },
  blocks: [
    {
      type: 'section',
      name: 'builder',
    },
    {
      type: 'section',
      name: 'return-loop',
    },
    {
      type: 'cards',
      title: 'How your membership programme works',
      lead: 'Design a programme that fits your business margins and builds genuine loyalty.',
      items: [
        {
          title: 'You control every condition',
          body: 'Set the points required, the member benefit, pass duration and minimum bill requirements. You can adjust your terms anytime.',
        },
        {
          title: 'Active customer exchange',
          body: 'Customers actively choose when to swap accumulated points for a pass. Passes never trigger accidentally or expire without notice.',
        },
        {
          title: 'Strictly your customers',
          body: 'Points belong exclusively to your store. They cannot be combined with or redeemed at neighbouring competitors.',
        },
      ],
    },
    {
      type: 'cards',
      title: 'Plan capacity details',
      lead: 'Loyalty customer and member capacities scale with your business tier.',
      columns: 2,
      items: [
        {
          title: 'Lane Growth (₹10,899/year)',
          body: 'Includes up to 200 enrolled loyalty customers and 50 active member passes, plus HeyLane Chat and 5 km offer visibility.',
          link: { label: 'Explore Growth', href: '/pricing/', audience: 'business' },
        },
        {
          title: 'Lane Pro (₹12,000/year)',
          body: 'Includes 1,000 loyalty customers (5×) and 200 members (4×), visit count badges in chat, and 15 km offer visibility.',
          link: { label: 'Explore Pro', href: '/pricing/', audience: 'business' },
        },
      ],
    },
    {
      type: 'cta',
      title: 'Design your own member pass',
      body: 'Book a demo and see how easily you can launch a neighbourhood membership programme.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;

