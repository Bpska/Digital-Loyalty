'use client';

import { useRef } from 'react';
import { ArrowRight, Layers, MapPin, MessageCircle, Ticket, Users } from 'lucide-react';
import { Icon } from '@/components/ui/Icon';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { businessHome } from '@/content/copy/business-home';
import { gsap, useGSAP } from '@/lib/gsap';

const { blueOcean } = businessHome;
/** One icon per row, in the order of `blueOcean.rows` */
const ROW_ICON = [MessageCircle, Users, Layers, MapPin, Ticket];

/**
 * "Stop chasing strangers. Start keeping regulars" (docs/08 → Blue Ocean, the ERRC grid).
 * One orchestrated moment: scrubbed, row by row, the old habit is struck through and the new
 * one lights. Reduced motion and no-JS show the end state (every line struck and lit).
 */
export function BlueOcean() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = root.current;
      if (!el || reduced) return;
      const rows = gsap.utils.toArray<HTMLElement>('[data-bo-row]', el);
      const tl = gsap.timeline({
        scrollTrigger: { trigger: el.querySelector('[data-bo-grid]'), start: 'top 72%', end: 'bottom 55%', scrub: 0.7 },
      });
      rows.forEach((row, i) => {
        const at = i * 0.6;
        // line-through (not a drawn line) so the strike follows every wrapped line
        tl.fromTo(row.querySelector('[data-bo-strike]'), { textDecorationColor: 'rgba(119,129,124,0)' }, { textDecorationColor: 'rgba(119,129,124,1)', duration: 0.5, ease: 'none' }, at)
          .fromTo(row.querySelector('[data-bo-stop]'), { color: '#0D1714' }, { color: '#4A5651', duration: 0.5, ease: 'none' }, at)
          .fromTo(row.querySelector('[data-bo-start]'), { opacity: 0.62 }, { opacity: 1, duration: 0.5, ease: 'none' }, at + 0.25)
          .fromTo(row.querySelector('[data-bo-tick]'), { scale: 0.6, backgroundColor: '#DEE2DC' }, { scale: 1, backgroundColor: '#DDEDE4', duration: 0.35, ease: 'none' }, at + 0.35);
      });
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <section ref={root} id="why" aria-labelledby="bo-h" className="section-pad bg-card">
      <div className="container-hl grid gap-10 md:grid-cols-[0.62fr_1.38fr] md:gap-16 lg:gap-20">
        <div className="flex flex-col">
          <h2 id="bo-h" className="max-w-[12ch] font-display text-h2 font-semibold">
            {blueOcean.title}
          </h2>
          <p className="mt-8 max-w-[22ch] border-t border-line pt-8 font-display text-[26px] leading-[1.2] font-semibold tracking-[-0.02em] text-ink max-md:hidden md:mt-auto lg:text-[30px]">
            {blueOcean.line}
          </p>
        </div>

        <div data-bo-grid>
          <div className="hidden grid-cols-[1fr_32px_1fr] gap-5 pb-3 text-[14px] font-semibold md:grid">
            <span className="text-ink-2">{blueOcean.stopLabel}</span>
            <span />
            <span className="text-emerald-deep">{blueOcean.startLabel}</span>
          </div>
          <ul>
            {blueOcean.rows.map((r, k) => {
              const RowIcon = ROW_ICON[k] ?? Layers;
              return (
                <li key={r.stop} data-bo-row className="grid gap-3 border-t border-line py-5 md:grid-cols-[1fr_32px_1fr] md:items-center md:gap-5 md:py-[22px]">
                  <p data-bo-stop className="flex items-start gap-3 text-[18px] leading-snug text-ink-2 md:text-[20px]">
                    <span className="mt-px grid size-8 shrink-0 place-items-center rounded-full text-ink-3 shadow-[inset_0_0_0_1px_var(--color-line)]">
                      <Icon icon={RowIcon} size={18} className="size-[18px]" />
                    </span>
                    <span>
                      <span className="sr-only">{blueOcean.stopLabel}: </span>
                      <span data-bo-strike className="line-through decoration-ink-3 decoration-[1.5px]">
                        {r.stop}
                      </span>
                    </span>
                  </p>
                  <span aria-hidden className="hidden text-ink-3 md:block">
                    <Icon icon={ArrowRight} size={20} />
                  </span>
                  <p data-bo-start className="flex items-start gap-3 text-[18px] leading-snug font-medium text-ink md:text-[22px]">
                    <span data-bo-tick className="mt-px grid size-8 shrink-0 place-items-center rounded-full bg-mint text-emerald-deep">
                      <Icon icon={RowIcon} size={18} className="size-[18px]" />
                    </span>
                    <span>
                      <span className="sr-only">{blueOcean.startLabel}: </span>
                      {r.start}
                    </span>
                  </p>
                </li>
              );
            })}
          </ul>
        </div>

        <p className="border-t border-line pt-7 font-display text-[24px] leading-[1.2] font-semibold tracking-[-0.02em] text-ink md:hidden">{blueOcean.line}</p>
      </div>
    </section>
  );
}
