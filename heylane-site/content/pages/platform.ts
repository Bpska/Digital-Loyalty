import type { FeaturePageContent } from './types';

/** /platform/ · FeaturePage (business). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Business tools, discovery & loyalty | HeyLane Platform',
    description: 'Understand HeyLane billing, inventory, customer profiles, direct inbox, rewards, memberships and retention reports.',
  },
  hero: {
    eyebrow: 'HeyLane Platform',
    h1: 'Run the day. Connect the next visit',
    lead: 'Billing, inventory, customer conversations and neighbour loyalty joined together in one platform for local businesses.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' },
      { label: 'Compare plans', href: '/pricing/', audience: 'business', variant: 'outline' },
    ],
    tone: 'night',
  },
  heroDemo: { key: 'business-chat' },
  blocks: [
    {
      type: 'section',
      name: 'tour',
    },
    {
      type: 'cards',
      title: 'Tools on every plan (Lane Base)',
      lead: 'Complete daily operations from day one, starting at ₹8,500 a year.',
      columns: 3,
      items: [
        {
          title: 'Billing & POS',
          body: 'Snappy counter billing, item management and daily revenue receipts built for fast-moving local retail.',
        },
        {
          title: 'Stock & sales reports',
          body: 'Real-time stock tracking and end-of-day sales totals without complicated spreadsheets.',
        },
        {
          title: 'Maps & Vibes presence',
          body: 'Your business profile, menu and location discoverable to residents across Bhubaneswar on Lane Maps.',
        },
      ],
    },
    {
      type: 'cards',
      title: 'Customer relationships (Lane Growth)',
      lead: 'Start building repeat business with messaging and loyalty from ₹10,899 a year.',
      columns: 3,
      items: [
        {
          title: 'HeyLane Chat',
          body: 'A customer inbox next to your billing screen, so chat, bills and loyalty stay in one product.',
        },
        {
          title: 'Points & member passes',
          body: 'Create custom points rules and annual member passes with conditions you control.',
        },
        {
          title: '5 km offer visibility',
          body: 'Publish neighbourhood offers visible to customers within 5 km on Lane Maps.',
        },
      ],
    },
    {
      type: 'cards',
      title: 'Growth & retention (Lane Pro)',
      lead: 'Scale your regular base with advanced recognition and analytics at ₹12,000 a year.',
      columns: 3,
      items: [
        {
          title: 'Visit count & badges',
          body: 'Every chat thread reveals customer visit count and premium member status at a glance.',
        },
        {
          title: '15 km offer visibility',
          body: '3× the geographic reach for your local offers across Bhubaneswar.',
        },
        {
          title: 'Performance dashboard',
          body: 'Track repeat customer frequency, active member pass adoption and monthly revenue growth.',
        },
      ],
    },
    {
      type: 'cta',
      title: 'See the platform in action',
      body: 'Schedule a tailored walkthrough of HeyLane Platform for your business category.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;

