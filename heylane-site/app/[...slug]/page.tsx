import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageRenderer } from '@/components/pages/PageRenderer';
import { JsonLd } from '@/components/seo/JsonLd';
import { getPage, pageRoutes } from '@/content/pages';
import { pageMetadata } from '@/lib/seo';
import { rootAudience } from '@/lib/site';

/**
 * Inner pages of the site at this build's root: heylane.in in the customer build (and preview),
 * business.heylane.in in the business build. Every route is registered in content/pages/index.ts.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  return pageRoutes(rootAudience).map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const content = getPage(rootAudience, slug);
  return content ? pageMetadata(rootAudience, slug.join('/'), content.meta) : {};
}

export default async function InnerPage({ params }: Props) {
  const { slug } = await params;
  const content = getPage(rootAudience, slug);
  if (!content) notFound();
  return (
    <>
      <PageRenderer content={content} audience={rootAudience} />
      {!content.meta.noindex && <JsonLd audience={rootAudience} route={slug.join('/')} meta={content.meta} />}
    </>
  );
}
