import type { CSSProperties } from 'react';
import { MapPin } from 'lucide-react';
import { BillingDemoLazy } from '@/components/demos/lazy';
import { Button } from '@/components/ui/Button';
import { HeadingLines } from '@/components/ui/HeadingLines';
import { Icon } from '@/components/ui/Icon';
import { businessHome } from '@/content/copy/business-home';

const { hero } = businessHome;

/**
 * "First visit. Fifth visit. Fiftieth." The three lines step from quiet to full white, so the
 * headline itself reads as visits adding up (gold stays rare: it is the CTA's, as on the customer
 * hero). The entrance is CSS only, so the headline paints with the first frame (LCP).
 * The billing demo (docs/08, the Trojan horse) rises in after the text; on mobile it sits below
 * the copy.
 */
export function Hero() {
  return (
    <section id="hero" data-header-theme="night" aria-labelledby="bhero-h" className="bhero relative overflow-hidden bg-night text-white">
      <div className="bhero-grid container-hl">
        <div className="@container">
          <p className="rise-in mb-7 flex items-center gap-2 text-base font-medium text-white/80" style={{ '--d': '0.05s' } as CSSProperties}>
            <Icon icon={MapPin} size={20} className="text-gold" />
            {hero.eyebrow}
          </p>
          <h1 id="bhero-h" className="bhero-title rise-lines font-display text-hero font-semibold">
            <HeadingLines lines={hero.title} mask />
          </h1>
          <p className="rise-in mt-7 max-w-[44ch] text-lead text-white/75" style={{ '--d': '0.42s' } as CSSProperties}>
            {hero.lead}
          </p>
          <div className="rise-in mt-10 flex flex-wrap gap-3" style={{ '--d': '0.52s' } as CSSProperties}>
            <Button href={hero.primaryCta.href} variant="gold">
              {hero.primaryCta.label}
            </Button>
            <Button href={hero.secondaryCta.href} variant="outline">
              {hero.secondaryCta.label}
            </Button>
          </div>
        </div>
        {/* The window runs off the right edge of the screen on desktop (stageshow → Frame it) */}
        <div className="bhero-demo rise-in [--d:0.6s]">
          <BillingDemoLazy eager />
        </div>
      </div>
    </section>
  );
}
