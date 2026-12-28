import type { CSSProperties } from 'react';
import { MapPin } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Button } from '@/components/ui/Button';
import { HeadingLines } from '@/components/ui/HeadingLines';
import { Icon } from '@/components/ui/Icon';
import { customerHome } from '@/content/copy/customer-home';
import { HeroSymbolView } from './HeroSymbolView';

const { hero } = customerHome;

/**
 * "Your city remembers you". The entrance is pure CSS (lines rise with expo.out, 0.12s stagger),
 * so the headline paints with the first frame and never waits for JavaScript (LCP).
 * The 3D symbol loads lazily after the text; until then the flat reverse symbol holds its place.
 */
export function Hero() {
  return (
    <section id="hero" data-anchor="hero" data-header-theme="night" aria-labelledby="hero-h" className="hero relative overflow-hidden bg-night text-white">
      <div className="hero-grid container-hl">
        <div data-anchor="hero-copy" className="hero-copy @container">
          <p className="rise-in mb-7 flex items-center gap-2 text-base font-medium text-white/80" style={{ '--d': '0.05s' } as CSSProperties}>
            <Icon icon={MapPin} size={20} className="text-gold" />
            {hero.eyebrow}
          </p>
          <h1 id="hero-h" className="rise-lines font-display text-hero font-semibold">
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
        <div data-anchor="hero-stage" className="hero-stage" aria-hidden>
          {/* Static fallback, replaced by the 3D symbol once it has drawn (html.has-3d) */}
          <Logo variant="symbol-reverse" height={375} label={null} className="hero-fallback" />
        </div>
      </div>
      {/* Pointer devices only: dropped on touch (07-KNOWN-ISSUES.md) */}
      <p className="hover-only absolute bottom-8 left-10 z-[1] flex items-center gap-3 text-sm text-white/60" aria-hidden>
        <i className="block h-px w-12 bg-white/40" />
        {hero.scrollCue}
      </p>
      <p className="hover-only absolute right-10 bottom-8 z-[1] text-sm text-white/55">{hero.logoNote}</p>
      <HeroSymbolView />
    </section>
  );
}
