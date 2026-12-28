// Seven categories. Lines from docs/01-PRODUCT.md; workflows from docs/02-COPY.md (CATS).
// Headings and labels carry no trailing periods (02-COPY.md → Copy rules).

export type WorkflowStep = { title: string; detail: string };

export type CategorySlug =
  | 'cafes'
  | 'restaurants'
  | 'accommodation'
  | 'grocery-kirana'
  | 'pharmacies'
  | 'clinics'
  | 'salons';

export type Category = {
  /** Matches the routes in reference/sitemap.csv (/discover/<slug>/, /industries/<slug>/) */
  slug: CategorySlug;
  name: string;
  /** Customer line (01-PRODUCT.md) */
  line: string;
  /** Sub-types the category must show, where it has them */
  types?: string;
  /** The same sub-types as a short list, shown as "Hotels · Guest houses · Homestays" */
  typeList?: readonly string[];
  /** Photo file stem in public/images/categories/ (06-ASSET-PROMPTS.md) */
  image: string;
  /** Business headline (01-PRODUCT.md) */
  businessLine: string;
  workflow: [WorkflowStep, WorkflowStep, WorkflowStep];
};

export const categories: Category[] = [
  {
    slug: 'cafes',
    name: 'Cafés',
    line: 'Your coffee spot. Your kind of people',
    image: 'cafes',
    businessLine: 'From the first coffee to a familiar face',
    workflow: [
      { title: 'Take the order', detail: 'Counter orders and billing in one place' },
      { title: 'Know your regulars', detail: 'Customer profiles and purchase history' },
      { title: 'Give a reason to return', detail: 'Points, member benefits and local offers' },
    ],
  },
  {
    slug: 'restaurants',
    name: 'Restaurants',
    line: 'Good food, with people who get you',
    image: 'restaurants',
    businessLine: 'Keep service moving. Keep guests coming back',
    workflow: [
      { title: 'Run the day', detail: 'Billing, inventory and sales reports' },
      // The mock said "HeyLane inbox"; the product name is HeyLane Chat (01-PRODUCT.md)
      { title: 'Stay in touch', detail: 'Answer guests in HeyLane Chat' },
      { title: 'Bring back familiar faces', detail: 'Offers and memberships on your terms' },
    ],
  },
  {
    slug: 'accommodation',
    name: 'Stays',
    line: 'Find a stay that feels right',
    types: 'Hotels, guest houses and homestays',
    typeList: ['Hotels', 'Guest houses', 'Homestays'],
    image: 'stays-hotel',
    businessLine: 'One place for the stay. More reasons to return',
    workflow: [
      { title: 'Choose your property type', detail: 'Hotel, guest house or homestay' },
      { title: 'Manage the stay', detail: 'Reservations, billing and sales reports' },
      { title: 'Build the guest relationship', detail: 'Guest history, enquiries and member benefits' },
    ],
  },
  {
    slug: 'grocery-kirana',
    name: 'Grocery & Kirana',
    line: 'Everyday essentials. Familiar faces',
    image: 'grocery-kirana',
    businessLine: 'Everyday shopping. Lasting relationships',
    workflow: [
      { title: 'Take preorders', detail: 'Customers plan their next shop with you' },
      { title: 'Manage the shop', detail: 'Billing, inventory, accounts and reports' },
      { title: 'Reward the next visit', detail: 'A loyalty programme for your neighbourhood' },
    ],
  },
  {
    slug: 'pharmacies',
    name: 'Pharmacies',
    line: 'Know your local pharmacy before you go',
    image: 'pharmacies',
    businessLine: 'Keep your pharmacy organised and connected',
    workflow: [
      { title: 'Run the counter', detail: 'Billing, stock and sales reports' },
      { title: 'Answer enquiries', detail: 'Customers ask your team inside HeyLane' },
      { title: 'Build familiarity', detail: 'Customer history and permitted offers' },
    ],
  },
  {
    slug: 'clinics',
    name: 'Clinics',
    line: 'Find a clinic. Start a conversation',
    image: 'clinics',
    businessLine: 'Help people find your clinic and reach your team',
    workflow: [
      { title: 'Be discoverable', detail: 'Your clinic and services on Lane Maps' },
      { title: 'Keep enquiries together', detail: 'Visit and service questions in one inbox' },
      { title: 'See the business clearly', detail: 'Billing and reports in one workspace' },
    ],
  },
  {
    slug: 'salons',
    name: 'Salons',
    line: 'Find your look. Find your people',
    types: 'Men’s, women’s and unisex',
    typeList: ['Men’s', 'Women’s', 'Unisex'],
    image: 'salons-unisex',
    businessLine: 'Make a great first visit the start of many',
    workflow: [
      { title: 'Be found locally', detail: 'Your salon and services on Lane Maps' },
      { title: 'Connect with clients', detail: 'Enquiries, history and billing together' },
      { title: 'Make regulars feel recognised', detail: 'Points that turn into your member pass' },
    ],
  },
];
