import type { FeaturePageContent } from './types';

/** /lane-maps/ · FeaturePage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Lane Maps | Local discovery in Bhubaneswar',
    description: 'Explore participating businesses near you in Bhubaneswar with Lane Maps. Discover a place and message the business directly.',
  },
  hero: {
    eyebrow: 'Lane Maps',
    h1: 'Your next favourite. Closer than you think',
    lead: 'Find participating cafés, salons, stays, shops, pharmacies and clinics around you in Bhubaneswar. Open a place, see familiar opinions and chat directly.',
    ctas: [
      { label: 'Explore places', href: '/discover/', audience: 'customer', variant: 'emerald' },
      { label: 'See Lane Vibes', href: '/lane-vibes/', audience: 'customer', variant: 'outline' },
    ],
  },
  heroDemo: { key: 'chat-phone' },
  blocks: [
    {
      type: 'cards',
      title: 'A neighbourhood map built for connection',
      lead: 'Lane Maps is not a generic directory with sponsored pins. It is a live view of participating local places where you can become a regular.',
      items: [
        {
          title: 'Find nearby places',
          body: 'Browse seven categories across Bhubaneswar: cafés, restaurants, stays, grocery stores, pharmacies, clinics and salons.',
        },
        {
          title: 'See familiar opinions',
          body: 'Tap any place to see what people in your contacts circle thought, powered by Lane Vibes.',
          link: { label: 'About Lane Vibes', href: '/lane-vibes/', audience: 'customer' },
        },
        {
          title: 'Direct conversation',
          body: 'Start a message in HeyLane Chat right from the map pin.',
        },
      ],
    },
    {
      type: 'split',
      id: 'opinions',
      title: 'Real context before you visit',
      body: 'Opening a spot on Lane Maps gives you trusted opinions from friends first, followed by open community feedback. Map visuals are illustrative previews.',
      points: [
        'Illustrative map previews in marketing materials',
        'Direct chat and member pass tracking for every place you visit',
      ],
      demo: { key: 'vibes-phone' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'Three steps from pin to regular',
      items: [
        { title: 'Locate', body: 'Discover participating businesses near you on Lane Maps.' },
        { title: 'Enquire', body: 'Open a place and send a quick message in HeyLane Chat.' },
        { title: 'Connect', body: 'Visit, earn business-specific points and build a regular member pass.' },
      ],
    },
    {
      type: 'cta',
      title: 'Discover your neighbourhood',
      body: 'HeyLane is launching in Bhubaneswar. Join early access to explore your local lane first.',
      links: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'gold' }],
    },
  ],
};

export default page;

