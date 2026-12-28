import type { FeaturePageContent } from './types';

/** /rewards/ · FeaturePage (customer). Title, H1 and description: reference/sitemap.csv. */
const page: FeaturePageContent = {
  template: 'feature',
  meta: {
    title: 'Points, rewards & membership passes | HeyLane',
    description: 'Understand business-specific points, rewards and membership passes. Choose benefits from participating local businesses.',
  },
  hero: {
    eyebrow: 'Rewards & Member Passes',
    h1: 'Your regular places. More rewarding',
    lead: 'Collect points that belong to each business you love. Exchange them for member passes on your own schedule.',
    ctas: [
      { label: 'Get early access', href: '#early', audience: 'customer', variant: 'emerald' },
      { label: 'Explore places', href: '/discover/', audience: 'customer', variant: 'outline' },
    ],
  },
  heroDemo: { key: 'chat-phone' },
  blocks: [
    {
      type: 'cards',
      title: 'How points and passes work',
      lead: 'Points are not money and never shared across different places. Each local business sets its own terms.',
      items: [
        {
          title: 'Specific to each business',
          body: 'Points you earn at a café stay with that café. They cannot be pooled, transferred or spent as cash.',
        },
        {
          title: 'You choose when to exchange',
          body: 'Reaching a points threshold never activates a pass automatically. You decide when to swap eligible points for a member pass.',
        },
        {
          title: 'Never tied to reviews',
          body: 'Rewards never depend on giving a positive review or rating. Your loyalty belongs strictly to your visits.',
        },
      ],
    },
    {
      type: 'split',
      id: 'sample-programme',
      title: 'A sample member programme',
      body: 'Every business decides its own pass rules. Here is an illustrative sample of how a favourite spot might reward regulars.',
      points: [
        '1,000 points needed to start the pass (Sample)',
        '12 months validity from activation (Sample)',
        '10% off eligible bills, minimum bill ₹300 (Sample)',
      ],
      demo: { key: 'chat-phone' },
      flip: true,
    },
    {
      type: 'cards',
      title: 'What a pass can include',
      lead: 'Local businesses design passes that fit their craft. All benefits are set independently by participating spots (Sample benefits).',
      columns: 3,
      items: [
        {
          title: 'Dining discount (Sample)',
          body: '10% off eligible bills with a minimum spend, valid on dine-in meals across the membership year.',
        },
        {
          title: 'Priority booking (Sample)',
          body: 'Early access to weekend salon slots or preferred seating at popular neighbourhood dining hours.',
        },
        {
          title: 'Complimentary welcome (Sample)',
          body: 'A seasonal beverage or pastry with your order when you present your active member pass chip in chat.',
        },
      ],
    },
    {
      type: 'cta',
      title: 'Start collecting member passes',
      body: 'HeyLane launches in Bhubaneswar soon. Join early access to be among the first recognized regulars.',
      links: [{ label: 'Get early access', href: '#early', audience: 'customer', variant: 'gold' }],
    },
  ],
};

export default page;

