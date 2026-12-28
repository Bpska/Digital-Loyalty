// Page content shapes (docs/09-PAGE-RECIPES.md). Every inner page is one file in content/pages/
// that default-exports a `PageContent`. The templates in components/pages/templates/ take all of
// their words and data from it, so a new page is a content file plus one line in content/pages/index.ts.
// Headings, labels and buttons carry no trailing period (02-COPY.md → Copy rules).

import type { CategorySlug } from '@/content/categories';
import type { PhotoKey } from '@/content/images';
import type { NavLink } from '@/content/navigation';

/** A link or button. `audience` omitted = the site the page is on. `href` is a route ("/book-demo/") or a home anchor ("#plans"). */
export type PageLink = NavLink;
export type ButtonLink = PageLink & { variant?: 'gold' | 'emerald' | 'ink' | 'outline' };

export type PageMeta = {
  /** Browser title, "Page | HeyLane" (reference/sitemap.csv) */
  title: string;
  description: string;
  /** From the sitemap's `indexing` column */
  noindex?: boolean;
};

/**
 * Product demos a page may show (docs/09 → Demos). Every one is a self-contained stageshow
 * component, so a page names it and nothing more.
 * - `billing`        billing window → regular toast (business)
 * - `business-chat`  HeyLane Chat as the business sees it, Lane Pro (business)
 * - `vibes-phone`    Lane Vibes tabs on a phone (customer; optional `slug` as above)
 * - `chat-phone`     asking a place a question in HeyLane Chat (customer; optional `slug` picks the place type, default café)
 * - `industry-card`  one industry's product card over its photo (business; needs `slug`)
 * - `safety-phone`   ride safety sheet and trip sharing on a phone (customer)
 */
export type DemoKey = 'billing' | 'business-chat' | 'vibes-phone' | 'chat-phone' | 'industry-card' | 'safety-phone';
export type DemoRef = { key: DemoKey; slug?: CategorySlug };

/** Whole homepage sections that may be placed on an inner page as they are */
export type SectionKey = 'blue-ocean' | 'tour' | 'return-loop' | 'builder' | 'plans' | 'rides';

export type Photo = { key: PhotoKey; alt: string; objectPosition?: string };

export type Hero = {
  /** A small label above the title: "Cafés · Bhubaneswar" */
  eyebrow?: string;
  /** One string: it wraps on its own, no manual line breaks */
  h1: string;
  lead: string;
  ctas?: ButtonLink[];
  /** `night` = the dark hero used on the homepages. Default `paper`. */
  tone?: 'paper' | 'night';
};

/** The body of most pages: blocks in reading order */
export type Block =
  | {
      type: 'split';
      id?: string;
      /** A small label: "Sample", "Planned". Keep honesty labels inside demos, not here, unless the text itself needs one. */
      tag?: string;
      title: string;
      body: string;
      points?: string[];
      demo?: DemoRef;
      /** Put the demo on the left on desktop */
      flip?: boolean;
    }
  | { type: 'cards'; id?: string; title: string; lead?: string; columns?: 2 | 3; items: { title: string; body: string; link?: PageLink }[] }
  | { type: 'steps'; id?: string; title: string; lead?: string; items: { title: string; body: string }[] }
  | {
      type: 'compare';
      id?: string;
      title: string;
      lead?: string;
      labels: { other: string; ours: string; included: string; notIncluded: string };
      rows: { label: string; other: boolean; sub?: string }[];
      demo?: DemoRef;
    }
  | { type: 'rollout'; title: string; lead?: string; steps: { when: string; where: string }[] }
  | { type: 'section'; name: SectionKey }
  | { type: 'cta'; title: string; body?: string; links: ButtonLink[] };

/** "More places like this": links to sibling category pages, by slug */
export type Related = { title: string; slugs: CategorySlug[] };

export type CategoryPageContent = {
  template: 'category';
  meta: PageMeta;
  slug: CategorySlug;
  hero: Hero;
  photo: Photo;
  blocks: Block[];
  related: Related;
};

export type IndustryPageContent = {
  template: 'industry';
  meta: PageMeta;
  slug: CategorySlug;
  hero: Hero;
  photo: Photo;
  blocks: Block[];
  related: Related;
};

export type FeaturePageContent = {
  template: 'feature';
  meta: PageMeta;
  hero: Hero;
  /** The demo beside the hero text */
  heroDemo: DemoRef;
  blocks: Block[];
};

export type HubItem = { slug: CategorySlug; title: string; line: string; href: string };
export type HubPageContent = {
  template: 'hub';
  meta: PageMeta;
  hero: Hero;
  /** `people` = customer category photos, `business` = business industry photos */
  photos: 'people' | 'business';
  items: HubItem[];
  blocks: Block[];
};

export type CityPageContent = {
  template: 'city';
  meta: PageMeta;
  hero: Hero;
  /** One of the maps rendered by `pnpm maps` (content/maps.ts) */
  map: { key: 'bhubaneswar-dark' | 'patia-light'; tag: string; alt: string };
  categoriesTitle: string;
  blocks: Block[];
};

export type FormField = {
  name: string;
  label: string;
  type: 'text' | 'email' | 'tel' | 'select' | 'textarea';
  required?: boolean;
  autoComplete?: string;
  placeholder?: string;
  options?: { value: string; label: string }[];
};

export type FormPageContent = {
  template: 'form';
  meta: PageMeta;
  hero: Hero;
  form: {
    title: string;
    /** Which configurable endpoint receives it (lib/site.ts) */
    endpoint: 'demo' | 'earlyAccess';
    /** Sent with the fields, so the receiver knows where it came from */
    source: string;
    fields: FormField[];
    submit: string;
    status: { sent: string; notSent: string; failed: string; invalid: string };
    note?: { text: string; link: PageLink };
  };
  /** A short list beside the form: what to tell us */
  aside: { title: string; items: string[] };
  blocks: Block[];
};

export type LegalPageContent = {
  template: 'legal';
  meta: PageMeta;
  hero: Pick<Hero, 'h1' | 'lead'>;
  /** TODO(owner): the date of the approved text. Shown as written. */
  updated?: string;
  sections: { heading: string; paragraphs?: string[]; list?: string[] }[];
};

export type AboutPageContent = {
  template: 'about';
  meta: PageMeta;
  hero: Hero;
  blocks: Block[];
};

export type PageContent =
  | CategoryPageContent
  | IndustryPageContent
  | FeaturePageContent
  | HubPageContent
  | CityPageContent
  | FormPageContent
  | LegalPageContent
  | AboutPageContent;
