import type { Metadata } from 'next';
import { BusinessHome } from '@/components/pages/BusinessHome';
import { CustomerHome } from '@/components/pages/CustomerHome';
import { homeMeta } from '@/content/pages/homes';
import { pageMetadata } from '@/lib/seo';
import { rootAudience } from '@/lib/site';

/**
 * The root of whichever site this build is: heylane.in in the customer build and in preview,
 * business.heylane.in in the business build (`NEXT_PUBLIC_SITE_AUDIENCE`, scripts/build-sites.mjs).
 */
export const metadata: Metadata = pageMetadata(rootAudience, '', homeMeta[rootAudience]);

export default function Home() {
  return rootAudience === 'business' ? <BusinessHome /> : <CustomerHome />;
}
