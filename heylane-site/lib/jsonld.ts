// JSON-LD for each page: Organization, WebSite, WebPage and BreadcrumbList. No ratings, review counts,
// user counts or contact details: those are not decided or not real (CLAUDE.md → Honesty).
// TODO(owner): operator legal name, support contact and social profiles, then add them to the Organization.

import { getPage } from '@/content/pages';
import type { PageMeta } from '@/content/pages/types';
import { canonicalUrl, domains, type Audience } from '@/lib/site';

const ORG_ID = `${domains.customer}/#organization`;

const siteName: Record<Audience, string> = { customer: 'HeyLane', business: 'HeyLane Business' };
const homeDescription: Record<Audience, string> = {
  customer: 'Discover local businesses, earn eligible rewards and enjoy membership benefits with HeyLane. Launching in Bhubaneswar, Odisha.',
  business: 'Billing, inventory, industry tools, Lane Maps and customer loyalty for local businesses in Bhubaneswar, Odisha.',
};

/** Page title without the " | HeyLane" suffix */
const shortTitle = (t: string): string => t.split(' | ')[0] ?? t;

function crumbs(audience: Audience, route: string, meta: Pick<PageMeta, 'title'>) {
  const list = [{ name: siteName[audience], url: canonicalUrl(audience) }];
  const segs = route.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  segs.forEach((_, i) => {
    const sub = segs.slice(0, i + 1);
    const leaf = i === segs.length - 1;
    const page = leaf ? null : getPage(audience, sub);
    // An intermediate folder with no page of its own has no URL, so it is left out
    if (!leaf && !page) return;
    list.push({ name: shortTitle(leaf ? meta.title : page!.meta.title), url: canonicalUrl(audience, sub.join('/')) });
  });
  return list;
}

/** One @graph for a page. `route` is '' for a home. */
export function pageJsonLd(audience: Audience, route: string, meta: Pick<PageMeta, 'title' | 'description'>) {
  const url = canonicalUrl(audience, route);
  const websiteId = `${domains[audience]}/#website`;
  const graph: Record<string, unknown>[] = [
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: 'HeyLane',
      url: domains.customer,
      logo: `${domains.customer}/brand/HeyLane-Symbol.svg`,
      areaServed: { '@type': 'City', name: 'Bhubaneswar' },
    },
    {
      '@type': 'WebSite',
      '@id': websiteId,
      name: siteName[audience],
      url: canonicalUrl(audience),
      description: homeDescription[audience],
      inLanguage: 'en-IN',
      publisher: { '@id': ORG_ID },
    },
    {
      '@type': 'WebPage',
      '@id': `${url}#webpage`,
      url,
      name: meta.title,
      description: meta.description,
      inLanguage: 'en-IN',
      isPartOf: { '@id': websiteId },
      about: { '@id': ORG_ID },
      breadcrumb: { '@id': `${url}#breadcrumb` },
    },
  ];
  const items = route === '' ? [{ name: siteName[audience], url }] : crumbs(audience, route, meta);
  graph.push({
    '@type': 'BreadcrumbList',
    '@id': `${url}#breadcrumb`,
    itemListElement: items.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
  });
  return { '@context': 'https://schema.org', '@graph': graph };
}
