import { Button } from '@/components/ui/Button';
import { businessHome } from '@/content/copy/business-home';
import { siteHref } from '@/lib/site';

const { founding } = businessHome;

/**
 * Founding businesses CTA (mock v3: the gold band, ink button).
 * TODO(owner): the "Be one of the first businesses on the lane" hook needs approval before launch
 * (01-PRODUCT.md). The demo enquiry form lives on /book-demo/ (phase 3) and posts to
 * NEXT_PUBLIC_DEMO_ENDPOINT.
 */
export function Founding() {
  return (
    <section id="founding" aria-labelledby="founding-h" className="bg-gold py-24 text-ink md:py-30">
      <div className="container-hl grid gap-10 md:grid-cols-[1.3fr_0.7fr] md:items-end md:gap-12">
        <div>
          <h2 id="founding-h" className="max-w-[15ch] font-display text-h2 font-semibold">
            {founding.title}
          </h2>
          <p className="mt-5 max-w-[46ch] text-lead text-ink/80">{founding.lead}</p>
        </div>
        <Button href={siteHref('business', founding.href)} variant="ink" className="justify-self-start md:justify-self-end">
          {founding.cta}
        </Button>
      </div>
    </section>
  );
}
