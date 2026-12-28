import type { FeaturePageContent } from './types';

/**
 * TODO(owner): confirm the monthly driver partner fee and billing cadence (not shown as a number).
 * /partners/riders/ · FeaturePage (business). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Ride with HeyLane | Driver partner model',
    description: 'Explore the planned fixed monthly platform subscription for driver partners, with no per-trip platform commission.',
  },
  hero: {
    eyebrow: 'Driver Partners · Coming soon',
    h1: 'One monthly platform fee. Your rides. Your earnings',
    lead: 'Explore the planned fixed monthly platform subscription for driver partners, with no per-trip platform commission.',
    ctas: [
      { label: 'Register interest', href: '/get-started/', audience: 'business', variant: 'gold' },
      { label: 'Customer ride info', href: '/rides/', audience: 'customer', variant: 'outline' },
    ],
    tone: 'night',
  },
  heroDemo: { key: 'safety-phone' },
  blocks: [
    {
      type: 'section',
      name: 'rides',
    },
    {
      type: 'cards',
      title: 'How the partner model works',
      lead: 'A fixed monthly platform fee, with no commission on individual trips.',
      items: [
        {
          title: 'No per-trip commission',
          body: 'No per-trip platform commission. You pay one monthly platform fee.',
        },
        {
          title: 'Fixed monthly platform subscription',
          body: 'You pay one monthly platform fee. The amount will be confirmed before launch.',
        },
        {
          title: 'Auto and bike partners first',
          body: 'Launching with licensed auto-rickshaw and bike riders in Bhubaneswar, expanding across Odisha within one year.',
        },
      ],
    },
    {
      type: 'steps',
      title: 'How onboarding will work',
      lead: 'Complete onboarding criteria and documentation checklists will be announced ahead of public launch.',
      items: [
        { title: 'Register interest', body: 'Submit an onboarding enquiry via HeyLane Business to get on the partner list.' },
        { title: 'Verification', body: 'Vehicle documentation, valid commercial licensing and identity verification.' },
        { title: 'Activate subscription', body: 'Start driving across Bhubaneswar once your subscription terms are confirmed.' },
      ],
    },
    {
      type: 'cta',
      title: 'Drive with HeyLane in Bhubaneswar',
      body: 'Register your interest today to receive updates on driver onboarding dates and platform subscription rates.',
      links: [{ label: 'Register interest', href: '/get-started/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;

