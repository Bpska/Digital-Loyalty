import type { Metadata } from 'next';
import type { PageMeta } from '@/content/pages/types';
import { canonicalUrl, domains, indexingOn, type Audience } from '@/lib/site';

const siteName: Record<Audience, string> = { customer: 'HeyLane', business: 'HeyLane Business' };

/** Robots for a page: noindex everywhere until launch approval, and always for pages the sitemap marks noindex */
export function robotsFor(noindex?: boolean): NonNullable<Metadata['robots']> {
  return !indexingOn || noindex ? { index: false, follow: false } : { index: true, follow: true };
}

/** Title, description, canonical, robots, Open Graph and Twitter card for one page. The OG image is app/og.png/route.tsx. */
export function pageMetadata(audience: Audience, route: string, meta: Pick<PageMeta, 'title' | 'description' | 'noindex'>): Metadata {
  const url = canonicalUrl(audience, route);
  const image = { url: `${domains[audience]}/og.png`, width: 1200, height: 630, alt: siteName[audience] };
  return {
    title: meta.title,
    description: meta.description,
    alternates: { canonical: url },
    robots: robotsFor(meta.noindex),
    openGraph: { type: 'website', locale: 'en_IN', siteName: siteName[audience], title: meta.title, description: meta.description, url, images: [image] },
    twitter: { card: 'summary_large_image', title: meta.title, description: meta.description, images: [image.url] },
  };
}
