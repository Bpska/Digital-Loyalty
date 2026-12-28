import { pageJsonLd } from '@/lib/jsonld';
import type { PageMeta } from '@/content/pages/types';
import type { Audience } from '@/lib/site';

/** Structured data for one page (lib/jsonld.ts). Rendered in the page body: it is data, not content. */
export function JsonLd({ audience, route, meta }: { audience: Audience; route: string; meta: Pick<PageMeta, 'title' | 'description'> }) {
  // "<" is escaped so no string can close the script element
  const json = JSON.stringify(pageJsonLd(audience, route, meta)).replace(/</g, '\\u003c');
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
