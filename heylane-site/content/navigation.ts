import { appLoginUrl, type Audience } from '@/lib/site';

/** `audience` omitted = the site the link is rendered on */
export type NavLink = { label: string; href: string; audience?: Audience };

type AudienceNav = {
  /** Accessible name for the header logo link */
  homeLabel: string;
  main: NavLink[];
  /** Link to the other audience's site */
  switchLink: NavLink;
  cta: NavLink;
  /** Link to the dashboard login (business site only) */
  login?: NavLink;
};

// Header navigation, approved in mock v3. Anchors point at home-page sections;
// inner pages are content files in content/pages/ (docs/09-PAGE-RECIPES.md); the footer links the finished ones.
// TODO(phase 3b): /terms/ and the business privacy and terms pages are not written yet.
export const headerNav: Record<Audience, AudienceNav> = {
  customer: {
    homeLabel: 'HeyLane home',
    main: [
      { label: 'How it works', href: '#how', audience: 'customer' },
      { label: 'Places', href: '#places', audience: 'customer' },
      { label: 'Lane Vibes', href: '#vibes', audience: 'customer' },
      { label: 'Passes', href: '#passes', audience: 'customer' },
      { label: 'Rides', href: '#rides', audience: 'customer' },
    ],
    switchLink: { label: 'For businesses', href: '/', audience: 'business' },
    cta: { label: 'Get early access', href: '#early', audience: 'customer' },
  },
  business: {
    homeLabel: 'HeyLane Business home',
    main: [
      { label: 'Industries', href: '#industries', audience: 'business' },
      { label: 'HeyLane Chat', href: '#chat', audience: 'business' },
      { label: 'Loyalty', href: '#builder', audience: 'business' },
      { label: 'Pricing', href: '#plans', audience: 'business' },
    ],
    switchLink: { label: 'For people', href: '/', audience: 'customer' },
    cta: { label: 'Book a demo', href: '#founding', audience: 'business' },
    login: { label: 'Log in', href: appLoginUrl },
  },
};

export type FooterColumn = { title: string; links: NavLink[] };

export const footerTagline = 'Local businesses. Stronger neighbourhoods. Made in Bhubaneswar, Odisha.';

export const footerColumns: FooterColumn[] = [
  {
    title: 'For people',
    links: [
      { label: 'How it works', href: '#how', audience: 'customer' },
      { label: 'Discover places', href: '/discover/', audience: 'customer' },
      { label: 'Lane Vibes', href: '/lane-vibes/', audience: 'customer' },
      { label: 'Bhubaneswar', href: '/bhubaneswar/', audience: 'customer' },
      { label: 'Passes', href: '#passes', audience: 'customer' },
      { label: 'Rides', href: '#rides', audience: 'customer' },
    ],
  },
  {
    title: 'For businesses',
    links: [
      { label: 'HeyLane Business', href: '/', audience: 'business' },
      { label: 'Industries', href: '/industries/', audience: 'business' },
      { label: 'HeyLane Chat', href: '/heylane-chat/', audience: 'business' },
      { label: 'Plans', href: '#plans', audience: 'business' },
      { label: 'Book a demo', href: '/book-demo/', audience: 'business' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '/about/', audience: 'business' },
      { label: 'Privacy', href: '/privacy/', audience: 'customer' },
      { label: 'Terms', href: '/terms/' },
    ],
  },
];

/** Dashboard login, shown in the business footer (the header takes it from headerNav.business.login) */
export const businessLogin: NavLink = { label: 'Log in', href: appLoginUrl };

// TODO(owner): support email, phone, address and social handles are not decided (01-PRODUCT.md)
export const footerBase = {
  copyright: `© ${new Date().getFullYear()} Logisaar Technologies Pvt Ltd`,
  note: 'Sample data on this site is illustrative',
};
