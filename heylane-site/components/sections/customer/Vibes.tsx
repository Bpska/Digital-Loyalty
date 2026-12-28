'use client';

import { useRef } from 'react';
import { AvatarStack } from '@/components/ui/Avatar';
import { Tag } from '@/components/ui/Tag';
import { VibesDemoLazy } from '@/components/demos/lazy';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { customerHome, samplePeople } from '@/content/copy/customer-home';
import { gsap, useGSAP } from '@/lib/gsap';

const { vibes } = customerHome;
const people = [samplePeople.AR, samplePeople.KS, samplePeople.PM];

/**
 * Lane Vibes: "Strangers give stars. Friends give reasons" (the blue-ocean contrast, docs/08).
 * Left: the contrast, stars card against friends card. Right: the Lane Vibes phone demo, whose
 * tabs switch between your circle and the community by themselves (pausable).
 * Scroll moment (one per section): the stars card dims to 60% as the friends card rises.
 */
export function Vibes() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (reduced || !root.current) return;
      const grid = root.current.querySelector('[data-vibes-grid]');
      gsap
        .timeline({ scrollTrigger: { trigger: grid, start: 'top 85%', end: 'top 35%', scrub: true } })
        .fromTo('[data-vibes-stars]', { opacity: 1 }, { opacity: 0.6, ease: 'none' }, 0)
        .fromTo('[data-vibes-friends]', { y: 48 }, { y: 0, ease: 'none' }, 0);
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  const [review] = vibes.lane.reviews;

  return (
    <section ref={root} id="vibes" aria-labelledby="vibes-h" className="section-pad bg-paper">
      <div data-vibes-grid className="container-hl grid items-center gap-12 md:grid-cols-[1.15fr_0.85fr] md:gap-16">
        <div>
          <h2 id="vibes-h" className="max-w-[13ch] font-display text-h2 font-semibold">
            {vibes.title}
          </h2>
          <div className="mt-10 grid gap-4 md:mt-12">
            <div data-vibes-stars className="flex items-center gap-6 rounded-card-lg bg-[#E9EAE4] p-6 text-ink-3 md:gap-8 md:p-8">
              <p className="shrink-0 font-display text-[56px] leading-none font-semibold tracking-[-0.03em] text-ink-3 md:text-[72px]">
                4.3<span className="text-[0.5em]"> ★</span>
              </p>
              <p>
                <b className="block font-semibold text-ink-2">{vibes.elsewhere.label}</b>
                <span className="text-ink-2">{vibes.elsewhere.body}</span>
              </p>
            </div>
            <div data-vibes-friends className="flex flex-col gap-4 rounded-card-lg bg-card p-6 shadow-[0_0_0_1px_var(--color-line)] md:p-8">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold text-emerald-deep">{vibes.lane.label}</p>
                <Tag tone="line">{vibes.illustrative}</Tag>
              </div>
              <div className="flex items-center gap-4">
                <AvatarStack people={people} size="size-12 text-sm" ring="ring-white" overlap="-ml-2" />
                <p className="max-w-[20ch] font-display text-[24px] leading-[1.1] font-semibold tracking-[-0.02em] md:text-[28px]">{vibes.lane.summary}</p>
              </div>
              {review && (
                <figure className="rounded-[20px] bg-paper p-5">
                  <blockquote className="text-[17px] leading-snug">{review.text}</blockquote>
                  <figcaption className="mt-2 text-sm text-ink-3">{review.by}</figcaption>
                </figure>
              )}
            </div>
          </div>
          <p className="mt-8 max-w-[52ch] text-ink-2">{vibes.footnote}</p>
        </div>
        <VibesDemoLazy className="mx-auto h-[min(680px,78svh)] w-auto min-w-0 max-w-full" />
      </div>
    </section>
  );
}
