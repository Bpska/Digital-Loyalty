import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PageRenderer } from '@/components/pages/PageRenderer';
import { JsonLd } from '@/components/seo/JsonLd';
import { getPage, pageRoutes } from '@/content/pages';
import { pageMetadata } from '@/lib/seo';
import { isPreview } from '@/lib/site';

/**
 * Preview build only: business.heylane.in's inner pages under /business. The business build serves
 * them at the root (app/[...slug]), so the site builds emit one throwaway page here and the build script drops the folder.
 */
export const dynamicParams = false;

export function generateStaticParams() {
  // "output: export" needs at least one route; scripts/build-sites.mjs drops the /business folder from the site builds
  const routes = pageRoutes('business');
  return (isPreview ? routes : routes.slice(0, 1)).map((slug) => ({ slug }));
}

type Props = { params: Promise<{ slug: string[] }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const content = getPage('business', slug);
  return content ? pageMetadata('business', slug.join('/'), content.meta) : {};
}

export default async function BusinessPage({ params }: Props) {
  const { slug } = await params;
  const content = getPage('business', slug);
  if (!content) notFound();
  return (
    <>
      <PageRenderer content={content} audience="business" />
      {!content.meta.noindex && <JsonLd audience="business" route={slug.join('/')} meta={content.meta} />}
    </>
  );
}
