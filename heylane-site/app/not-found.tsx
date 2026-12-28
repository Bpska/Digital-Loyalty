import type { Metadata } from 'next';
import { SiteShell } from '@/components/layout/SiteShell';
import { Button } from '@/components/ui/Button';
import { rootAudience } from '@/lib/site';

// Always noindex, launch or not. Static hosts serve this file as 404.html for any unknown path.
export const metadata: Metadata = {
  title: rootAudience === 'business' ? 'Page not found | HeyLane Business' : 'Page not found | HeyLane',
  robots: { index: false, follow: false },
};

const copy = {
  customer: {
    lead: 'The page you opened is not here. It may have moved, or the link may have a typo.',
    links: [
      { label: 'Go to the homepage', href: '/', variant: 'emerald' as const },
      { label: 'Browse places', href: '/discover/', variant: 'outline' as const },
    ],
  },
  business: {
    lead: 'The page you opened is not here. It may have moved, or the link may have a typo.',
    links: [
      { label: 'Go to the homepage', href: '/', variant: 'emerald' as const },
      { label: 'See pricing', href: '/pricing/', variant: 'outline' as const },
    ],
  },
};

export default function NotFound() {
  const c = copy[rootAudience];
  return (
    <SiteShell audience={rootAudience}>
      <section aria-labelledby="nf-h" className="bg-paper pt-[calc(var(--header-h)+72px)] pb-24 text-ink md:pb-32">
        <div className="container-hl">
          <p className="mb-5 text-sm font-semibold tracking-wide text-ink-2 uppercase">Error 404</p>
          <h1 id="nf-h" className="font-display text-hero max-w-[16ch] font-semibold">
            This page is not here.
          </h1>
          <p className="text-lead text-ink-2 mt-6 max-w-[46ch]">{c.lead}</p>
          <div className="mt-9 flex flex-wrap gap-3">
            {c.links.map((l) => (
              <Button key={l.href} href={l.href} variant={l.variant}>
                {l.label}
              </Button>
            ))}
          </div>
        </div>
      </section>
    </SiteShell>
  );
}
