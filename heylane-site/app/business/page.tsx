import type { Metadata } from 'next';
import { BusinessHome } from '@/components/pages/BusinessHome';
import { homeMeta } from '@/content/pages/homes';
import { pageMetadata } from '@/lib/seo';

/** Preview build only: business.heylane.in's home under /business. The business build serves it at the root (app/page.tsx). */
export const metadata: Metadata = pageMetadata('business', '', homeMeta.business);

export default function BusinessPreviewHome() {
  return <BusinessHome />;
}
