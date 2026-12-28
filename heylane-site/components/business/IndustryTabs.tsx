'use client';

import { startTransition, useId, useRef, useState, type KeyboardEvent } from 'react';
import { IndustryFrame } from './IndustryFrame';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { categories } from '@/content/categories';
import { industryFrame, industryPhoto } from '@/content/images';
import { ease, gsap, motion, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/cn';

/**
 * The seven industries as tabs (WAI-ARIA tabs: arrow keys, Home and End move and select).
 * All seven panels stay mounted and share one grid cell; the inactive ones are `inert`,
 * `aria-hidden` and invisible, so a tap changes visibility and never mounts or lays out a new
 * subtree (phase 2.7, fix 3). The tap's state change runs in a transition, and hovering or
 * focusing a tab decodes its photo ahead of the click. Every workflow stays crawlable in the HTML.
 * Each panel: the category photo with a product UI card for that industry beside it (docs/08;
 * framing in content/images.ts), then the business headline, the sub-types where the category has
 * them, and the three workflow steps from content/categories.ts.
 * On narrow screens the tab row scrolls sideways with a 24px fade on the right edge.
 * Motion: the incoming panel's photo and text rise in (0.5s, expo.out); reduced motion swaps instantly.
 */
export function IndustryTabs() {
  const [active, setActive] = useState(0);
  const base = useId();
  const root = useRef<HTMLDivElement>(null);
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const reduced = useReducedMotion();
  const changed = useRef(false);

  useGSAP(
    () => {
      if (!changed.current || reduced) return;
      const panel = root.current?.querySelector(`[data-panel="${active}"]`);
      if (!panel) return;
      gsap.from(panel.querySelectorAll('[data-rise]'), { autoAlpha: 0, y: 12, duration: motion.tab, stagger: 0.04, ease: ease.tab });
    },
    { scope: root, dependencies: [active, reduced] },
  );

  // `fromKey`: arrow keys move focus and keep the tab in view. A tap or click already has focus on
  // the tab, so it skips the focus move and the scroll (layout work that held up the next frame).
  function select(i: number, fromKey = false) {
    changed.current = true;
    startTransition(() => setActive(i));
    if (!fromKey) return;
    const tab = tabs.current[i];
    tab?.focus();
    tab?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }

  /** Decode the tab's photo before the click, so the swap has nothing to decode */
  function warm(i: number) {
    const img = root.current?.querySelector<HTMLImageElement>(`[data-panel="${i}"] img`);
    img?.decode().catch(() => {});
  }

  function onKey(e: KeyboardEvent<HTMLButtonElement>, i: number) {
    const n = categories.length;
    const next = { ArrowRight: (i + 1) % n, ArrowLeft: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    select(next, true);
  }

  return (
    <div ref={root}>
      <div className="industry-tabs -mx-(--gutter) overflow-x-auto px-(--gutter) sm:mx-0 sm:overflow-visible sm:px-0">
        <div role="tablist" aria-label="Business types" className="flex w-max gap-2 pb-1 sm:w-auto sm:flex-wrap">
          {categories.map((c, i) => (
            <button
              key={c.slug}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`${base}-tab-${i}`}
              aria-selected={i === active}
              aria-controls={`${base}-panel-${i}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => select(i)}
              onPointerEnter={() => warm(i)}
              onFocus={() => warm(i)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                'hl-press min-h-[46px] shrink-0 rounded-pill px-5 text-[15px] font-medium',
                i === active ? 'bg-ink text-white' : 'bg-paper text-ink-2 hover:bg-line/70 hover:text-ink',
              )}
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-7 grid">
      {categories.map((c, i) => (
        <div
          key={c.slug}
          role="tabpanel"
          id={`${base}-panel-${i}`}
          aria-labelledby={`${base}-tab-${i}`}
          aria-hidden={i !== active || undefined}
          inert={i !== active || undefined}
          tabIndex={i === active ? 0 : -1}
          data-panel={i}
          className={cn('col-start-1 row-start-1', i !== active && 'pointer-events-none invisible')}
        >
          <IndustryFrame slug={c.slug} photo={industryPhoto(c.slug)} objectPosition={industryFrame(c.slug).objectPosition} rise />
          <div className="mt-8 grid gap-6 md:mt-10 md:grid-cols-[0.9fr_1.6fr] md:gap-12">
            <div>
              <h3 data-rise className="max-w-[18ch] font-display text-[28px] leading-[1.06] font-semibold tracking-[-0.03em] md:text-[34px]">
                {c.businessLine}
              </h3>
              {c.typeList && (
                <p data-rise className="mt-2.5 font-semibold text-emerald-deep">
                  {c.typeList.join(' · ')}
                </p>
              )}
            </div>
            <ol className="grid gap-x-6 sm:grid-cols-3">
              {c.workflow.map((s, k) => (
                <li key={s.title} data-rise className="border-t border-line py-4">
                  <span aria-hidden className="block font-display text-[15px] font-semibold text-emerald-deep nums">
                    {String(k + 1).padStart(2, '0')}
                  </span>
                  <b className="mt-1 block font-display text-[18px] font-semibold tracking-[-0.01em]">{s.title}</b>
                  <span className="text-base text-ink-2">{s.detail}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}
