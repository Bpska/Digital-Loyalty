'use client';

import { useRef, type ElementType } from 'react';
import { useReducedMotion } from './MotionProvider';
import { gsap, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/cn';

/**
 * Words start at 30% and light up as you read (owner decision, phase 4c). This is below 3:1 contrast for a word
 * that has not been reached yet, which is accepted for this one scroll-driven line. The sentence is ordinary text
 * (not aria-hidden), so screen readers read it whole at full strength, and reduced motion shows it at 100%.
 */
const DIM = 0.3;

/**
 * Statement text whose words light up as you read (04-MOTION.md → Manifesto).
 * Each word is its own span, rendered by React (no text-splitting plugin to ship), so the sentence stays
 * ordinary text for screen readers. Without JavaScript or with reduced motion it renders at 100%.
 */
export function StatementText({ text, as: Tag = 'p', className }: { text: string; as?: ElementType; className?: string }) {
  const ref = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el || reduced) return;
      const words = el.querySelectorAll('.st-word');
      gsap.fromTo(
        words,
        { opacity: DIM },
        {
          opacity: 1,
          ease: 'none',
          stagger: 0.12,
          scrollTrigger: { trigger: el, start: 'top 80%', end: 'bottom 50%', scrub: true },
        },
      );
    },
    { dependencies: [reduced, text], revertOnUpdate: true },
  );

  const words = text.split(' ');
  return (
    <Tag ref={ref} className={cn('font-display text-statement font-semibold', className)}>
      {words.map((w, i) => (
        <span key={i}>
          <span className="st-word relative inline-block">{w}</span>
          {i < words.length - 1 ? ' ' : null}
        </span>
      ))}
    </Tag>
  );
}
