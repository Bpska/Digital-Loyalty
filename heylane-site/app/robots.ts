import type { MetadataRoute } from 'next';
import { indexingOn, siteUrl } from '@/lib/site';

export const dynamic = 'force-static';

/** Closed until the owner approves the production launch (lib/site.ts → indexingOn) */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: indexingOn ? { userAgent: '*', allow: '/' } : { userAgent: '*', disallow: '/' },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
