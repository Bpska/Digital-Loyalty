'use client';

import { useRef } from 'react';
import { Logo } from '@/components/brand/Logo';
import { EarlyAccessForm } from '@/components/forms/EarlyAccessForm';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { customerHome } from '@/content/copy/customer-home';
import { ease, gsap, motion, useGSAP } from '@/lib/gsap';

const { early } = customerHome;

/**
 * Finale: the wordmark, letters rising in order (45ms stagger, as in the logo animation kit),
 * then early access. The letters are the official wordmark paths, only moved, never redrawn.
 */
export function Finale() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      if (reduced || !root.current) return;
      const letters = root.current.querySelectorAll('[data-finale-mark] path');
      gsap.from(letters, {
        y: 90,
        opacity: 0,
        duration: motion.entrance,
        ease: ease.entrance,
        stagger: 0.045,
        scrollTrigger: { trigger: '[data-finale-mark]', start: 'top 85%', toggleActions: 'play none none reverse' },
      });
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <section ref={root} id="early" aria-labelledby="early-h" className="bg-card pt-24 pb-24 text-center md:pt-36 md:pb-32">
      <div className="container-hl">
        <div data-finale-mark className="mx-auto w-[min(1100px,100%)] [&_svg]:h-auto [&_svg]:w-full">
          <Logo variant="wordmark" height={244} />
        </div>
        <h2 id="early-h" className="mt-14 font-display text-[clamp(32px,3.4vw,52px)] leading-[1.05] font-semibold tracking-[-0.02em]">
          {early.title}
        </h2>
        <EarlyAccessForm className="mt-8" />
      </div>
    </section>
  );
}
