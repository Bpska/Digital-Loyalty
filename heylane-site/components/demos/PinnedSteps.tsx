'use client';

import { useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { useMotion } from '@/components/motion/MotionProvider';
import { ease, gsap, motion, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/cn';

/**
 * Pinned product tours (docs/08 → Motion v2): the section pins, each step is a label with label
 * snapping, and beats are time-based (0.45s), triggered by the label the scroll settles on.
 * The step list doubles as progress buttons: a click scrolls to that step (keyboard accessible).
 * Reduced motion: no pin; the buttons switch steps directly and every beat shows its end state.
 *
 * `onStep(i, instant)` is called whenever the active step changes. `scrub(progress)` (optional)
 * receives the pinned progress 0–1 for scrubbed parts.
 */
export function usePinnedSteps({
  section,
  count,
  perStep = 0.6,
  onStep,
  scrub,
  id,
}: {
  section: RefObject<HTMLElement | null>;
  count: number;
  /** Scroll distance between steps, in viewport heights */
  perStep?: number;
  onStep: (i: number, instant: boolean) => void;
  scrub?: (progress: number) => void;
  id: string;
}) {
  const { reduced, lenis } = useMotion();
  const [active, setActive] = useState(0);
  const current = useRef(-1);
  const stRef = useRef<ScrollTrigger | null>(null);
  const onStepRef = useRef(onStep);
  const scrubRef = useRef(scrub);
  // Latest callbacks, without rebuilding the pin on every render
  useLayoutEffect(() => {
    onStepRef.current = onStep;
    scrubRef.current = scrub;
  });

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;
      const go = (i: number, instant: boolean) => {
        if (i === current.current && !instant) return;
        current.current = i;
        setActive(i);
        onStepRef.current(i, instant);
      };
      if (reduced) {
        go(Math.max(0, current.current), true);
        scrubRef.current?.(1);
        return;
      }
      const last = count - 1;
      const stepOf = (p: number) => Math.min(last, Math.max(0, Math.round(p * last)));
      const tl = gsap.timeline({
        scrollTrigger: {
          id,
          trigger: root,
          start: 'top top',
          end: () => `+=${window.innerHeight * perStep * last}`,
          pin: true,
          scrub: motion.scrub,
          invalidateOnRefresh: true,
          snap: { snapTo: 'labels', duration: { min: motion.snapMin, max: motion.snapMax }, ease: ease.travel, delay: 0.05 },
          onUpdate: (self) => {
            go(stepOf(self.progress), false);
            scrubRef.current?.(self.progress);
          },
          onRefresh: (self) => {
            go(self.scroll() >= self.start ? stepOf(self.progress) : 0, true);
            scrubRef.current?.(self.progress);
          },
        },
      });
      for (let i = 0; i < count; i++) {
        tl.addLabel(`s${i}`, i);
        if (i < last) tl.to({}, { duration: 1 });
      }
      stRef.current = tl.scrollTrigger ?? null;
      return () => {
        stRef.current = null;
        current.current = -1;
      };
    },
    { scope: section, dependencies: [reduced, count, perStep], revertOnUpdate: true },
  );

  const goTo = (i: number) => {
    const st = stRef.current;
    if (reduced || !st) {
      current.current = i;
      setActive(i);
      onStepRef.current(i, true);
      return;
    }
    const y = st.start + ((st.end - st.start) * i) / Math.max(1, count - 1);
    if (lenis) lenis.scrollTo(y, { duration: 0.9 });
    else window.scrollTo({ top: y, behavior: 'smooth' });
  };

  return { active, goTo, reduced };
}

/** The step list: numbered buttons with a title and a line. The active one is full ink. */
export function StepList({
  steps,
  active,
  onSelect,
  className,
  trail,
}: {
  steps: readonly { name: string; line: string }[];
  active: number;
  onSelect: (i: number) => void;
  className?: string;
  trail?: (i: number) => ReactNode;
}) {
  return (
    <ol className={cn('tour-steps', className)}>
      {steps.map((s, i) => (
        <li key={s.name} className={cn('tour-step', i === active && 'is-active')}>
          <button type="button" className="tour-step-btn" aria-current={i === active ? 'step' : undefined} onClick={() => onSelect(i)}>
            <span className="tour-num nums" aria-hidden>
              {String(i + 1).padStart(2, '0')}
            </span>
            <span className="min-w-0">
              <span className="tour-step-name">{s.name}</span>
              <span className="tour-step-line">{s.line}</span>
            </span>
            {trail?.(i)}
          </button>
        </li>
      ))}
    </ol>
  );
}

/** Progress dots for narrow screens, also buttons */
export function StepDots({ count, active, onSelect, labels }: { count: number; active: number; onSelect: (i: number) => void; labels: readonly string[] }) {
  return (
    <div className="flex gap-1" role="group" aria-label="Steps">
      {Array.from({ length: count }, (_, i) => (
        <button key={i} type="button" onClick={() => onSelect(i)} aria-label={labels[i]} aria-current={i === active ? 'step' : undefined} className="grid h-11 min-w-8 place-items-center">
          <i className={cn('block h-1.5 rounded-full transition-[width,background-color] duration-[var(--dur-tab)] ease-[var(--ease-power2-out)]', i === active ? 'w-6 bg-emerald' : 'w-1.5 bg-ink/20')} />
        </button>
      ))}
    </div>
  );
}
