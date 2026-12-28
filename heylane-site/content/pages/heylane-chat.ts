import type { FeaturePageContent } from './types';

/**
 * /heylane-chat/ · FeaturePage example (business). Renamed from /platform/customer-inbox/ in phase 3a.
 * Facts: docs/01-PRODUCT.md → HeyLane Chat (from Lane Growth; visit count and member badge on Lane Pro).
 */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Direct customer inbox | HeyLane Business',
    description: 'Keep business enquiries and customer conversations inside HeyLane, without switching to WhatsApp.',
  },
  hero: {
    eyebrow: 'HeyLane Chat',
    h1: 'Keep the conversation. Inside HeyLane',
    lead: 'Customers message you from the HeyLane app. Chat, billing and loyalty live in one product, so you never switch apps to answer.',
    ctas: [
      { label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' },
      { label: 'See plans', href: '#plans', audience: 'business', variant: 'outline' },
    ],
    tone: 'night',
  },
  heroDemo: { key: 'business-chat' },
  blocks: [
    {
      type: 'compare',
      title: 'The WhatsApp Business alternative',
      lead: 'Enquiries, bills and loyalty sit side by side, so the person asking is already a customer you know.',
      labels: { other: 'Chat apps', ours: 'HeyLane Chat', included: 'Included', notIncluded: 'Not included' },
      rows: [
        { label: 'Customers message you directly', other: true },
        { label: 'Billing in the same product', other: false },
        { label: 'Points and member passes in the same product', other: false },
        { label: 'Visit count and member badge in every chat', other: false, sub: 'Lane Pro' },
      ],
    },
    {
      type: 'steps',
      title: 'What you see in a conversation',
      items: [
        { title: 'A customer asks', body: 'A question about a table, a service or an order arrives in your inbox.' },
        { title: 'You answer in the thread', body: 'Reply from the same place you bill and manage your programme.' },
        { title: 'Lane Pro shows who they are', body: 'Every chat shows the customer’s visit count and whether they are a member.' },
      ],
    },
    {
      type: 'cards',
      title: 'Which plan includes it',
      columns: 2,
      items: [
        { title: 'Lane Growth', body: 'HeyLane Chat, customer profiles and purchase history, points, rewards and member passes.', link: { label: 'See plans', href: '#plans', audience: 'business' } },
        { title: 'Lane Pro', body: 'Everything in Growth, plus the visit count and member badge in every chat and the full performance dashboard.', link: { label: 'See plans', href: '#plans', audience: 'business' } },
      ],
    },
    {
      type: 'cta',
      title: 'See your own inbox',
      body: 'Book a demo and we will walk through HeyLane Chat with your business type in mind.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;
