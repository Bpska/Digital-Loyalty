import type { MetadataRoute } from 'next';
import { pages } from '@/content/pages';
import { canonicalUrl, rootAudience } from '@/lib/site';

export const dynamic = 'force-static';

/** This site's indexable pages. Pages the sitemap marks noindex (forms, legal, get-app) are left out. No fake lastModified dates. */
export default function sitemap(): MetadataRoute.Sitemap {
  const routes = Object.entries(pages[rootAudience])
    .filter(([, p]) => !p.meta.noindex)
    .map(([route]) => canonicalUrl(rootAudience, route));
  return [canonicalUrl(rootAudience), ...routes].map((url) => ({ url }));
}
