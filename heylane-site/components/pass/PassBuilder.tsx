'use client';

import { useRef, useState } from 'react';
import { PassCard } from './PassCard';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { businessHome } from '@/content/copy/business-home';
import { ease, gsap, motion } from '@/lib/gsap';
import { cn } from '@/lib/cn';

const { builder } = businessHome;
type Key = (typeof builder.controls)[number]['key'];

/**
 * "Design the pass they'll come back for". Four segmented controls (native radio groups, so
 * arrow keys and screen readers work as expected) and a live pass preview. The business sets
 * points, validity, benefit and minimum bill; the copy never implies a pass activates by itself.
 * The preview rests at a slight angle and flattens on hover or focus; each change gives the card
 * a short turn (0.6s, expo.out). Reduced motion: flat card, instant updates.
 */
export function PassBuilder() {
  const [picked, setPicked] = useState<Record<Key, number>>(
    () => Object.fromEntries(builder.controls.map((c) => [c.key, c.initial])) as Record<Key, number>,
  );
  const card = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  const out = (key: Key) => {
    const c = builder.controls.find((x) => x.key === key)!;
    return c.options[picked[key]]?.out ?? '';
  };

  // Event handler only (never during render)
  function flick() {
    const el = card.current;
    if (reduced || !el) return;
    gsap.fromTo(el, { rotationY: -10 }, { rotationY: 0, duration: motion.entrance, ease: ease.entrance, overwrite: true });
  }

  return (
    <div className="grid items-center gap-12 md:grid-cols-2 md:gap-16">
      <div>
        <h2 id="builder-h" className="max-w-[14ch] font-display text-h2 font-semibold">
          {builder.title}
        </h2>
        <p className="mt-6 max-w-[44ch] text-lead text-ink-2">{builder.lead}</p>
        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          {builder.controls.map((c) => (
            <fieldset key={c.key} className="min-w-0">
              <legend className="mb-2 text-[14px] font-semibold text-ink-2">{c.label}</legend>
              <div className="flex rounded-[14px] bg-card p-1 shadow-[inset_0_0_0_1px_var(--color-line)]">
                {c.options.map((o, i) => {
                  const on = picked[c.key] === i;
                  return (
                    <label
                      key={o.label}
                      className={cn(
                        'hl-press relative flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-[10px] px-2 text-center text-[14px] font-medium whitespace-nowrap',
                        'has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold',
                        on ? 'bg-ink text-white' : 'text-ink-2 hover:text-ink',
                      )}
                    >
                      <input
                        type="radio"
                        name={`pass-${c.key}`}
                        value={i}
                        checked={on}
                        onChange={() => {
                          setPicked((p) => ({ ...p, [c.key]: i }));
                          flick();
                        }}
                        className="sr-only"
                      />
                      {o.label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          ))}
        </div>
      </div>

      <div className="builder-stage grid min-h-[360px] place-items-center rounded-[32px] bg-card px-6 py-12 md:min-h-[460px]">
        <div className="builder-pass w-full max-w-[440px]">
          <div ref={card} aria-live="polite" aria-label={builder.previewLabel} role="group">
            <PassCard
              variant="cafe"
              name={builder.business}
              kind={out('validity')}
              benefit={out('benefit')}
              className="min-h-[250px] gap-6 rounded-[28px] p-7 shadow-float [--pass-benefit:24px] [--pass-name:28px] [--pass-emboss:36px] [--pass-footer:14px] sm:min-h-[270px]"
              footer={
                <>
                  <span>{out('minimum')}</span>
                  <span>{out('points')}</span>
                </>
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
