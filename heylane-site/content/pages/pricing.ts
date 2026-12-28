import type { FeaturePageContent } from './types';

/**
 * TODO(owner): confirm tax treatment and GST invoicing details; multi-location rules are undecided.
 * /pricing/ · FeaturePage (business). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Lane Base, Growth, Pro & Custom | HeyLane Pricing',
    description: 'Compare HeyLane plans. Lane Pro is ₹12,000 per year with 1,000 loyalty customers, 200 members and local offer visibility up to 15 km.',
  },
  hero: {
    eyebrow: 'Pricing & Plans',
    h1: 'Your tools today. Room for tomorrow',
    lead: 'Four plans, priced per year. Compare Lane Base at ₹8,500 to Lane Pro at ₹12,000.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' },
      { label: 'Explore platform', href: '/platform/', audience: 'business', variant: 'outline' },
    ],
    tone: 'night',
  },
  heroDemo: { key: 'billing' },
  blocks: [
    {
      type: 'section',
      name: 'plans',
    },
    {
      type: 'cards',
      title: 'Good to know before you choose',
      lead: 'How the plans are billed and what the numbers mean.',
      columns: 2,
      items: [
        {
          title: 'Annual billing & taxes',
          body: 'All plans are priced per business, per year, plus applicable taxes.',
        },
        {
          title: 'Custom plans shaped with you',
          body: 'Larger multi-counter setups or specific industry requirements can be tailored directly with the HeyLane team.',
          link: { label: 'Talk to us', href: '/book-demo/', audience: 'business' },
        },
        {
          title: 'Plan capacity',
          body: 'Loyalty customer and member counts are plan capacities.',
        },
        {
          title: 'Planned capacity add-ons',
          body: 'Paid capacity add-ons for additional loyalty members and customers are planned. Rates will be confirmed before production rollout.',
        },
      ],
    },
    {
      type: 'cta',
      title: 'Find the right plan for your counter',
      body: 'Get in touch with our team for a tailored walkthrough and onboarding plan.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;

