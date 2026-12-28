import type { FeaturePageContent } from './types';

/** /rides/ · FeaturePage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'HeyLane Rides | A new way around your neighbourhood',
    description: 'Explore planned auto and bike rides, clear fare details and in-ride safety tools from HeyLane in Bhubaneswar.',
  },
  hero: {
    eyebrow: 'HeyLane Rides · Coming soon',
    h1: 'More of your city. Less getting in the way',
    lead: 'Auto and bike rides planned for Bhubaneswar. See your fare before you confirm, with no added booking fee and built-in safety tools.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'Ride safety tools', href: '/safety/', audience: 'customer', variant: 'outline' },
    ],
  },
  heroDemo: { key: 'safety-phone' },
  blocks: [
    {
      type: 'section',
      name: 'rides',
    },
    {
      type: 'steps',
      title: 'How HeyLane Rides will work',
      lead: 'HeyLane Rides is planned and in development. Here is how daily trips around Bhubaneswar are designed.',
      items: [
        {
          title: 'Request your ride',
          body: 'Choose an auto or bike for your trip across Bhubaneswar directly in the HeyLane app.',
        },
        {
          title: 'See the fare clearly',
          body: 'Review the trip fare before you confirm. HeyLane charges no added booking fee; standard trip fare and disclosed charges apply.',
        },
        {
          title: 'Ride with safety tools',
          body: 'Access planned trip sharing, emergency SOS shortcuts and trusted contact notifications throughout your journey.',
        },
      ],
    },
    {
      type: 'cards',
      title: 'A model built around drivers and riders',
      lead: 'A sustainable neighbourhood transportation model where driver partners keep what they earn.',
      items: [
        {
          title: 'Safety tools built into the ride',
          body: 'Explore planned features like one-tap trip sharing with family and quick access to emergency services.',
          link: { label: 'Explore ride safety', href: '/safety/', audience: 'customer' },
        },
        {
          title: 'Driver partner model',
          body: 'Drivers pay one fixed monthly platform fee with zero per-trip commission. Keep what you earn from your rides.',
          link: { label: 'Ride with HeyLane', href: '/partners/riders/', audience: 'business' },
        },
      ],
    },
    {
      type: 'cta',
      title: 'Be first on the lane',
      body: 'HeyLane Rides is launching in Bhubaneswar. Join early access to stay informed on rollout dates.',
      links: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'gold' }],
    },
  ],
};

export default page;

