import type { FeaturePageContent } from './types';

/** /safety/ · FeaturePage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Ride safety tools | HeyLane',
    description: 'Explore planned SOS, trip sharing and trusted-contact tools in the HeyLane ride experience.',
  },
  hero: {
    eyebrow: 'Safety · Planned',
    h1: 'Help should stay within reach',
    lead: 'Explore planned SOS shortcuts, trip sharing and trusted contact tools in the HeyLane ride experience.',
    ctas: [
      { label: 'Explore rides', href: '/rides/', audience: 'customer', variant: 'emerald' },
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'outline' },
    ],
  },
  heroDemo: { key: 'safety-phone' },
  blocks: [
    {
      type: 'cards',
      title: 'Safety features planned for your ride',
      lead: 'Every safety feature is designed to keep you in control of what you share and who you notify.',
      items: [
        {
          title: 'Share your trip',
          body: 'Send live trip status and vehicle details to trusted contacts with a single tap from the ride screen.',
        },
        {
          title: 'Emergency SOS shortcut',
          body: 'A dedicated shortcut to connect with emergency services quickly if assistance is needed during a trip.',
        },
        {
          title: 'You choose trusted contacts',
          body: 'Select specific contacts in your circle for automatic ride sharing when travelling after dark or across town.',
        },
      ],
    },
    {
      type: 'split',
      id: 'demo-honesty',
      title: 'Your controls, your choice',
      body: 'These safety features are planned as part of HeyLane Rides. The interactive demos on this marketing website never request location permissions, read address books or send real alerts.',
      points: [
        'You decide what you share and with whom',
        'Website previews run entirely in your browser without tracking',
      ],
      demo: { key: 'safety-phone' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'How trip sharing will work',
      items: [
        { title: 'Start your ride', body: 'Confirm your auto or bike trip and view your driver details.' },
        { title: 'Open safety tools', body: 'Tap the safety icon at any point during your journey.' },
        { title: 'Notify your circle', body: 'Share a secure trip link with contacts you specify.' },
      ],
    },
    {
      type: 'cta',
      title: 'Learn more about HeyLane Rides',
      body: 'HeyLane Rides and ride safety features will launch in Bhubaneswar. Join early access for updates.',
      links: [
        { label: 'Explore rides', href: '/rides/', audience: 'customer', variant: 'gold' },
        { label: 'Get early access', href: '#early', audience: 'customer', variant: 'outline' },
      ],
    },
  ],
};

export default page;

