'use client';

import { useRef } from 'react';
import { KonarkWheel } from '@/components/art/KonarkWheel';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { customerHome } from '@/content/copy/customer-home';
import { gsap, useGSAP } from '@/lib/gsap';
import { RolloutSteps } from './RolloutSteps';

const { local } = customerHome;
/** The city's name, set as the section's visual. It repeats the title, so it is hidden from assistive tech. */
const CITY = local.steps[0]?.where ?? 'Bhubaneswar';

/**
 * "Made in Bhubaneswar. Starting here". The city's name as a large outlined word, the Konark
 * wheel beside it on desktop (below it on mobile), then the rollout line drawing
 * Now → Odisha → other states, scrubbed. The wheel turns with scroll, scrubbed, 90° in all
 * (a quarter turn, under the 120° cap; 90 is a multiple of the 45° symmetry so it ends as it
 * started). No new colours: emerald outline and ink hairlines on paper.
 * Reduced motion: the line is drawn, every step is shown and the wheel is still.
 */
export function Local() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = root.current;
      if (!el || reduced) return;
      const rules = gsap.utils.toArray<HTMLElement>('[data-roll-rule]', el);
      const texts = gsap.utils.toArray<HTMLElement>('[data-roll-text]', el);
      const dot = el.querySelector('[data-roll-dot]');
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el.querySelector('[data-roll]'), start: 'top 95%', end: 'top 55%', scrub: true },
      });
      if (dot) tl.fromTo(dot, { scale: 0 }, { scale: 1, duration: 0.15, ease: 'power2.inOut' }, 0);
      rules.forEach((rule, i) => {
        const at = 0.1 + i * 0.3;
        // clip-path, not scaleX: the planned steps are dashed and must not squash while drawing
        tl.fromTo(rule, { clipPath: 'inset(-4px 100% -4px 0)' }, { clipPath: 'inset(-4px 0% -4px 0)', duration: 0.3 }, at);
        // Text rises into place instead of fading: a faded label fails 4.5:1 contrast mid-scroll (phase 4b)
        if (texts[i]) tl.fromTo(texts[i], { yPercent: 25 }, { yPercent: 0, duration: 0.15 }, at);
      });
      gsap.fromTo(
        '[data-city]',
        { yPercent: 12 },
        { yPercent: -12, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } },
      );
      gsap.fromTo(
        '[data-wheel]',
        { rotation: 0 },
        { rotation: 90, ease: 'none', scrollTrigger: { trigger: '[data-wheel]', start: 'top bottom', end: 'bottom top', scrub: true } },
      );
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <section ref={root} aria-labelledby="local-h" className="local section-pad overflow-hidden bg-paper">
      <div className="container-hl">
        <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr] md:items-end md:gap-16">
          <h2 id="local-h" className="max-w-[13ch] font-display text-h2 font-semibold">
            {local.title}
          </h2>
          <p className="max-w-[40ch] text-lead text-ink-2">{local.lead}</p>
        </div>
        <div className="mt-14 grid items-center gap-10 md:mt-20 md:grid-cols-[1fr_auto] md:gap-12">
          <div aria-hidden className="local-city">
            <span data-city className="local-city-word font-display font-semibold">
              {CITY}
            </span>
          </div>
          <div data-wheel className="local-wheel mx-auto">
            <KonarkWheel />
          </div>
        </div>
        <div data-roll>
          <RolloutSteps steps={local.steps} className="mt-10 md:mt-14" />
        </div>
      </div>
    </section>
  );
}
