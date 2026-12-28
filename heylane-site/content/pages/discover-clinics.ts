import type { CategoryPageContent } from './types';

/** /discover/clinics/ · CategoryPage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: CategoryPageContent = {
  template: 'category',
  slug: 'clinics',
  meta: {
    title: 'Clinics in Bhubaneswar | HeyLane',
    description: 'Find a clinic. Start a conversation. Explore participating clinics through Lane Maps, Lane Vibes and direct conversations.',
  },
  hero: {
    eyebrow: 'Clinics · Bhubaneswar',
    h1: 'Find a clinic. Start a conversation',
    lead: 'Explore participating clinics through Lane Maps, Lane Vibes and direct conversations.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'See how it works', href: '#how', audience: 'customer', variant: 'outline' },
    ],
  },
  photo: { key: 'clinics', alt: 'A modern, welcoming clinic reception and consultation area in Bhubaneswar', objectPosition: '55% 40%' },
  blocks: [
    {
      type: 'split',
      id: 'chat',
      title: 'Message the front desk',
      body: 'Get in touch with the clinic reception via HeyLane Chat. Ask about consultation hours, available services or directions before your visit.',
      points: ['Message directly with the front desk team', 'Keep your questions in one clean thread'],
      demo: { key: 'chat-phone', slug: 'clinics' },
    },
    {
      type: 'split',
      id: 'vibes',
      title: 'Opinions from your circle',
      body: 'Lane Vibes shows general clinic feedback from your contacts first. If nobody you know has visited yet, community feedback is available to help guide your choice.',
      points: ['Every community review stays available', 'Rewards never depend on a positive review'],
      demo: { key: 'vibes-phone', slug: 'clinics' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'Connecting with a local clinic',
      items: [
        { title: 'Find it on Lane Maps', body: 'Locate participating neighbourhood clinics across Bhubaneswar.' },
        { title: 'Ask your people', body: 'See general experiences from your contacts, then message the clinic.' },
        { title: 'Visit with clarity', body: 'Arrive knowing consultation timings and clinic facilities in advance.' },
      ],
    },
    {
      type: 'cta',
      title: 'Be one of the first regulars',
      body: 'HeyLane is launching in Bhubaneswar. Leave your email and join the early access list.',
      links: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'gold' }],
    },
  ],
  related: {
    title: 'More places in your neighbourhood',
    slugs: ['cafes', 'restaurants', 'accommodation', 'grocery-kirana', 'pharmacies', 'salons'],
  },
};

export default page;

