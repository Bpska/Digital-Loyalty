import type { FeaturePageContent } from './types';

/** /solutions/inventory-management/ · FeaturePage (business). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Inventory management software in Bhubaneswar | HeyLane',
    description: 'Keep stock, bills and sales reports connected for your business with HeyLane.',
  },
  hero: {
    eyebrow: 'Inventory Management',
    h1: 'Know your stock. Plan your next step',
    lead: 'Keep stock, bills and sales reports connected for your business with HeyLane. Included in every plan.',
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
      title: 'Connected stock and sales records',
      lead: 'Stock counts update automatically as bills are issued, eliminating discrepancies between counter and backroom.',
      items: [
        {
          title: 'Stock connected to every bill',
          body: 'Every item rung up at the counter automatically deducts from your recorded inventory count in real time.',
        },
        {
          title: 'Low stock awareness',
          body: 'Easily spot items running low before your counter runs out of popular essentials.',
        },
        {
          title: 'Preorders & accounts for grocery',
          body: 'Grocery and kirana stores gain customer preorder notes and regular account tracking alongside daily stock.',
        },
      ],
    },
    {
      type: 'split',
      id: 'grocery-tools',
      title: 'Tailored for everyday retail',
      body: 'Track item movements and daily stock across shifts without manual tallying.',
      points: [
        'Inventory counts updated with every counter receipt',
        'Sales and stock reports side by side on every plan',
      ],
      demo: { key: 'industry-card', slug: 'grocery-kirana' },
      flip: true,
    },
    {
      type: 'steps',
      title: 'How stock management works',
      items: [
        { title: 'Track items', body: 'Set your initial inventory counts for products and supplies.' },
        { title: 'Bill orders', body: 'Counter sales automatically update remaining stock quantities.' },
        { title: 'Reconcile', body: 'Compare physical counts with system records at the end of each week.' },
      ],
    },
    {
      type: 'cta',
      title: 'Get control of your inventory',
      body: 'See how HeyLane inventory and billing keep your business running smoothly.',
      links: [{ label: 'Book a demo', href: '/book-demo/', audience: 'business', variant: 'gold' }],
    },
  ],
};

export default page;

