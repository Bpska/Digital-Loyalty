'use client';

import { useEffect, useRef, useState } from 'react';
import { CompareTable } from '@/components/pricing/CompareTable';
import { PlanCard } from '@/components/pricing/PlanCard';
import { Button } from '@/components/ui/Button';
import { Disclosure } from '@/components/ui/Disclosure';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { businessHome } from '@/content/copy/business-home';
import { compareRows as staticCompareRows, plans as staticPlans, pricingNote as staticPricingNote, upgradeStrip as staticUpgradeStrip } from '@/content/plans';
import { fetchPublicPricing, type DynamicPricingState } from '@/lib/pricing-api';
import { appLoginUrl, buildBusinessRegisterUrl, resolveAppBase } from '@/lib/site';
import { cn } from '@/lib/cn';
import { ease, gsap, motion, ScrollTrigger, useGSAP } from '@/lib/gsap';

const { plans: copy } = businessHome;
/** The plan buttons' target: the home's #founding section by default */
const HOME_DEMO = '#founding';
const labels = { title: copy.compareTitle, included: copy.included, notIncluded: copy.notIncluded };

const INITIAL_PRICING: DynamicPricingState = {
  plans: staticPlans,
  compareRows: staticCompareRows,
  title: copy.title,
  pricingNote: staticPricingNote,
  upgradeStrip: staticUpgradeStrip,
};

function planGridColumnsClass(plans: DynamicPricingState['plans']): string {
  if (plans.length === 4) {
    return 'lg:grid-cols-[1fr_1fr_1.15fr_1fr] lg:items-stretch';
  }
  if (plans.length === 3) {
    const idx = plans.findIndex((p) => p.featured);
    if (idx === 0) return 'lg:grid-cols-[1.15fr_1fr_1fr] lg:items-stretch';
    if (idx === 1) return 'lg:grid-cols-[1fr_1.15fr_1fr] lg:items-stretch';
    if (idx === 2) return 'lg:grid-cols-[1fr_1fr_1.15fr] lg:items-stretch';
    return 'lg:grid-cols-3 lg:items-stretch';
  }
  if (plans.length === 2) {
    return 'lg:grid-cols-2 lg:items-stretch';
  }
  if (plans.length <= 1) {
    return 'lg:grid-cols-1 lg:max-w-[420px]';
  }
  return 'lg:grid-cols-4 lg:items-stretch';
}

/**
 * Pricing, with the decoy rules of 01-PRODUCT.md: Lane Pro is the dominant card ("Best value",
 * "Only ₹1,101 more than Growth", 5× 4× 3×) and comes first below 1180px; the upgrade strip and
 * the full comparison follow. Dynamically syncs live plans & copy from Master Panel via
 * `/api/v1/public/pricing` while keeping static fallback ready on first paint.
 * Motion (04-MOTION.md → Pricing): the cards rise in, the badge drops in last and the strip slides in.
 */
export function Plans({ demoHref = HOME_DEMO }: { demoHref?: string } = {}) {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();
  const [pricing, setPricing] = useState<DynamicPricingState>(INITIAL_PRICING);
  const [appBase, setAppBase] = useState<string>(appLoginUrl);

  useEffect(() => {
    setAppBase(resolveAppBase());
  }, []);

  useEffect(() => {
    let active = true;
    let ctrl: AbortController | null = null;
    const sync = () => {
      ctrl?.abort();
      ctrl = new AbortController();
      fetchPublicPricing(copy.title, ctrl.signal)
        .then((next) => {
          if (active && next) setPricing(next);
        })
        .catch(() => {
          // Keep static fallback / last known live pricing when API is unreachable.
        });
    };
    sync();
    const onVisible = () => {
      if (document.visibilityState === 'visible') sync();
    };
    window.addEventListener('focus', sync);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      active = false;
      ctrl?.abort();
      window.removeEventListener('focus', sync);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);

  useEffect(() => {
    ScrollTrigger.refresh();
  }, [pricing.plans.length, pricing.pricingNote]);

  useGSAP(
    () => {
      const el = root.current;
      if (!el || reduced) return;
      const grid = el.querySelector('[data-plan-grid]');
      const tl = gsap.timeline({ scrollTrigger: { trigger: grid, start: 'top 80%', once: true } });
      tl.from('.plan-card', { y: 48, autoAlpha: 0, duration: motion.entrance, stagger: motion.entranceStagger, ease: ease.entrance }, 0)
        .from('[data-best]', { y: -18, autoAlpha: 0, duration: 0.5, ease: ease.entrance }, 0.45);
      gsap.from('[data-strip]', {
        x: -40,
        autoAlpha: 0,
        duration: motion.entrance,
        ease: ease.entrance,
        scrollTrigger: { trigger: '[data-strip]', start: 'top 88%', once: true },
      });
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  const featuredPlan = pricing.plans.find((p) => p.featured) ?? pricing.plans[0];
  const [stripLead, ...stripRest] = pricing.upgradeStrip.split(/(?<=\.) /);

  return (
    <section ref={root} id="plans" aria-labelledby="plans-h" className="section-pad overflow-hidden bg-card">
      <div className="container-hl">
        <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr] md:items-end md:gap-16">
          <h2 id="plans-h" className="max-w-[15ch] font-display text-h2 font-semibold">
            {pricing.title}
          </h2>
          <p className="max-w-[44ch] text-lead text-ink-2">{copy.lead}</p>
        </div>

        <div data-plan-grid className={cn('plan-grid mt-16 grid gap-4 pt-4 sm:grid-cols-2', planGridColumnsClass(pricing.plans))}>
          {pricing.empty ? (
            <div className="col-span-full rounded-[28px] bg-paper p-8 text-center text-ink-2">
              No active plans are currently published in Master Panel.
            </div>
          ) : (
            pricing.plans.map((p) => (
              <PlanCard key={p.id} plan={p} href={buildBusinessRegisterUrl(appBase, p)} perYear={copy.perYear} className={p.featured ? 'max-lg:order-first lg:-translate-y-4' : undefined} />
            ))
          )}
        </div>

        {pricing.upgradeStrip && (
          <div data-strip className="mt-10 flex flex-col items-start gap-6 rounded-3xl bg-night px-7 py-7 text-white md:flex-row md:items-center md:justify-between md:gap-8 md:px-8">
            <p className="max-w-[70ch] text-white/80">
              <strong className="font-semibold text-white">{stripLead}</strong> {stripRest.join(' ')}
            </p>
            {featuredPlan && (
              <Button href={buildBusinessRegisterUrl(appBase, featuredPlan)} variant="gold" className="shrink-0">
                {featuredPlan.cta}
              </Button>
            )}
          </div>
        )}

        {/* Featured plan first on mobile, as with the cards; one table is display:none at each size */}
        {!pricing.empty && (
          <Disclosure label={copy.compareToggle} className="mt-10">
            <CompareTable className="max-md:hidden" labels={labels} plans={pricing.plans} rows={pricing.compareRows} />
            <CompareTable className="md:hidden" labels={labels} plans={pricing.plans} rows={pricing.compareRows} featuredFirst />
          </Disclosure>
        )}
        <p className="mt-5 max-w-[80ch] text-[14px] text-ink-3">{pricing.pricingNote}</p>
      </div>
    </section>
  );
}
