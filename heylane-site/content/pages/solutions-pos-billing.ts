import type { FeaturePageContent } from './types';

/** /solutions/pos-billing/ · FeaturePage (business). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'POS & billing software in Bhubaneswar | HeyLane',
    description: 'Bring billing, everyday operations and relevant industry tools together for your local business.',
  },
  hero: {
    eyebrow: 'POS & Billing',
    h1: 'Keep the counter moving. Keep the day clear',
    lead: 'Bring billing, everyday operations and relevant industry tools together for your local business. Included in every plan from ₹8,500 a year.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' },
      { label: 'See plans', href: '/pricing/', audience: 'business', variant: 'outline' },
    ],
    tone: 'night',
  },
  heroDemo: { key: 'billing' },
  blocks: [
    {
      type: 'cards',
      title: 'Counter billing built for speed',
      lead: 'A streamlined point-of-sale interface designed for fast retail counters across Bhubaneswar.',
      items: [
        {
          title: 'Included on every plan',
          body: 'Lane Base at ₹8,500/year includes full POS billing, product catalogs and daily revenue reports from day one.',
        },
        {
          title: 'Every bill builds a regular',
          body: 'On Lane Growth and Lane Pro, each transaction quietly links to the customer profile, recording visit counts and earning points.',
        },
        {
          title: 'Clear daily reconciliations',
          body: 'Close your counter with confidence using clean, automated end-of-day sales totals and payment breakdowns.',
        },
      ],
    },
    {
      type: 'split',
      id: 'billing-demo',
      title: 'Recognition at the moment of sale',
      body: 'When a returning patron checks out, your counter interface discreetly displays their visit history, helping your staff acknowledge valued regulars.',
      points: [
        'Fast receipt printing and order tallying',
        'Customer visit milestones and member recognition toasts',
      ],
      demo: { key: 'billing' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'Simple onboarding in three steps',
      items: [
        { title: 'Add your catalogue', body: 'Load your products, services or menu items with our simple import setup.' },
        { title: 'Run the counter', body: 'Ring up orders quickly on your desktop or counter tablet.' },
        { title: 'Review daily reports', body: 'Access clear daily sales totals and customer visit summaries.' },
      ],
    },
    {
      type: 'cta',
      title: 'Upgrade your billing counter',
      body: 'See how HeyLane POS billing fits your business. Book a tailored demo today.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;

