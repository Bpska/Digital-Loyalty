// Plans and prices. Must match docs/01-PRODUCT.md exactly. Never add discounts or add-on prices.

export type PlanId = 'base' | 'growth' | 'pro' | 'custom' | (string & {});

export type PlanItem = { text: string; multiplier?: string };

export type Plan = {
  id: PlanId;
  apiId?: string;
  code?: string;
  name: string;
  positioning: string;
  price: string;
  /** Rupees per year, for maths. null for Custom */
  priceValue: number | null;
  perDay: string;
  includes?: string;
  items: PlanItem[];
  cta: string;
  featured?: boolean;
  badge?: string;
  delta?: string | null;
};

export const plans: Plan[] = [
  {
    id: 'base',
    name: 'Lane Base',
    positioning: 'Run your counter',
    price: '₹8,500',
    priceValue: 8500,
    perDay: 'About ₹23 a day',
    items: [
      { text: 'Billing and POS' },
      { text: 'Inventory and sales reports' },
      { text: 'Tools for your industry' },
      { text: 'Listed on Lane Maps and Lane Vibes' },
    ],
    cta: 'Start with Base',
  },
  {
    id: 'growth',
    name: 'Lane Growth',
    positioning: 'Start your loyalty programme',
    price: '₹10,899',
    priceValue: 10899,
    perDay: 'About ₹30 a day',
    includes: 'Everything in Base, plus',
    items: [
      { text: 'HeyLane Chat' },
      { text: 'Customer profiles and purchase history' },
      { text: 'Points, rewards and member passes' },
      { text: '200 loyalty customers and 50 members' },
      { text: 'Local offers up to 5 km' },
    ],
    cta: 'Choose Growth',
  },
  {
    id: 'pro',
    name: 'Lane Pro',
    positioning: 'Turn customers into regulars',
    price: '₹12,000',
    priceValue: 12000,
    perDay: 'About ₹33 a day',
    includes: 'Everything in Growth, plus',
    items: [
      { text: '1,000 loyalty customers', multiplier: '5×' },
      { text: '200 members', multiplier: '4×' },
      { text: 'Local offers up to 15 km', multiplier: '3×' },
      { text: 'Visit count and member badge in every chat' },
      { text: 'Full performance dashboard' },
    ],
    cta: 'Choose Lane Pro',
    featured: true,
  },
  {
    id: 'custom',
    name: 'Custom',
    positioning: 'Built around you',
    price: 'Let’s talk',
    priceValue: null,
    perDay: 'Priced for your needs',
    items: [
      { text: 'Pick only the tools you need' },
      { text: 'Set your own capacity' },
      { text: 'Plan it with the HeyLane team' },
    ],
    cta: 'Talk to us',
  },
];

export const proBadge = 'Best value';
export const proDelta = 'Only ₹1,101 more than Growth';
export const upgradeStrip =
  'Growth to Pro is only ₹1,101 more a year. That’s 5× the loyalty customers, 4× the members, 3× the offer reach, every customer’s visits inside chat and the full dashboard.';
// TODO(owner): tax treatment is not confirmed yet (01-PRODUCT.md)
export const pricingNote =
  'Prices are per business, per year, plus applicable taxes. Paid add-ons for more loyalty customers and members are planned. Rates will be confirmed.';

/** Comparison table. `true` = included, `false` = not included, string = shown as text */
export type CompareCell = boolean | string;
export type CompareRow = { label: string; cells: Record<string, CompareCell> };

export const compareRows: CompareRow[] = [
  { label: 'Price per year', cells: { base: '₹8,500', growth: '₹10,899', pro: '₹12,000', custom: 'Let’s talk' } },
  { label: 'Billing and POS', cells: { base: true, growth: true, pro: true, custom: 'Your choice' } },
  { label: 'Inventory and sales reports', cells: { base: true, growth: true, pro: true, custom: 'Your choice' } },
  { label: 'Tools for your industry', cells: { base: true, growth: true, pro: true, custom: 'Your choice' } },
  { label: 'Listed on Lane Maps and Lane Vibes', cells: { base: true, growth: true, pro: true, custom: true } },
  { label: 'HeyLane Chat', cells: { base: false, growth: true, pro: true, custom: 'Your choice' } },
  { label: 'Customer profiles and purchase history', cells: { base: false, growth: true, pro: true, custom: 'Your choice' } },
  { label: 'Points, rewards and member passes', cells: { base: false, growth: true, pro: true, custom: 'Your choice' } },
  { label: 'Loyalty customers', cells: { base: false, growth: '200', pro: '1,000 (5×)', custom: 'Your capacity' } },
  { label: 'Members', cells: { base: false, growth: '50', pro: '200 (4×)', custom: 'Your capacity' } },
  { label: 'Local offers reach', cells: { base: false, growth: '5 km', pro: '15 km (3×)', custom: 'Your choice' } },
  { label: 'Visit count and member badge in every chat', cells: { base: false, growth: false, pro: true, custom: 'Your choice' } },
  { label: 'Full performance dashboard', cells: { base: false, growth: false, pro: true, custom: 'Your choice' } },
];

/** Sample loyalty programme. Always shown with a "Sample" label (01-PRODUCT.md) */
export const samplePass = {
  points: 1000,
  validity: '12 months',
  benefit: '10% off eligible bills',
  minimumBill: '₹300',
} as const;
