'use client';

import { useRef, useState } from 'react';
import { Photo } from '@/components/ui/Photo';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { categories } from '@/content/categories';
import type { PhotoKey } from '@/content/images';
import { gsap, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/cn';

/**
 * The seven categories (04-MOTION.md → Places list).
 * - Desktop (hover + fine pointer): a photo follows the cursor (quickTo, 0.5s lag) and shows the hovered row.
 * - Touch / narrow: each row has a thumbnail; the row nearest the centre activates (gold name, photo grows).
 */
export function CategoryList() {
  const root = useRef<HTMLDivElement>(null);
  const floater = useRef<HTMLDivElement>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = root.current;
      const fl = floater.current;
      if (!el || !fl) return;
      const mm = gsap.matchMedia();

      // Desktop: cursor-following photo
      mm.add('(hover: hover) and (pointer: fine) and (min-width: 960px)', () => {
        const xTo = gsap.quickTo(fl, 'x', { duration: reduced ? 0 : 0.5, ease: 'power2.inOut' });
        const yTo = gsap.quickTo(fl, 'y', { duration: reduced ? 0 : 0.5, ease: 'power2.inOut' });
        const list = el.querySelector('ul');
        let shown = false;
        const move = (e: PointerEvent) => {
          if (!shown) {
            // First frame: jump to the cursor instead of flying in from the corner
            gsap.set(fl, { x: e.clientX, y: e.clientY });
            shown = true;
          }
          xTo(e.clientX);
          yTo(e.clientY);
        };
        const enter = () => gsap.to(fl, { autoAlpha: 1, scale: 1, duration: reduced ? 0 : 0.4, ease: 'expo.out', overwrite: 'auto' });
        const leave = () => {
          shown = false;
          gsap.to(fl, { autoAlpha: 0, scale: 0.85, duration: reduced ? 0 : 0.3, ease: 'power2.inOut', overwrite: 'auto' });
        };
        list?.addEventListener('pointermove', move);
        list?.addEventListener('pointerenter', enter);
        list?.addEventListener('pointerleave', leave);
        return () => {
          list?.removeEventListener('pointermove', move);
          list?.removeEventListener('pointerenter', enter);
          list?.removeEventListener('pointerleave', leave);
        };
      });

      // Touch and narrow screens: the row crossing the centre line is active
      if (!reduced) {
        mm.add('not ((hover: hover) and (pointer: fine) and (min-width: 960px))', () => {
          const rows = gsap.utils.toArray<HTMLElement>('li', el);
          const triggers = rows.map((row) =>
            ScrollTrigger.create({ trigger: row, start: 'top center', end: 'bottom center', toggleClass: 'is-active' }),
          );
          return () => triggers.forEach((t) => t.kill());
        });
      }
      return () => mm.revert();
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <div ref={root} className="category-list">
      <ul className="border-t border-white/14">
        {categories.map((c, i) => (
          <li
            key={c.slug}
            className={cn('category-row', hovered === i && 'is-hovered')}
            onPointerEnter={() => setHovered(i)}
            onPointerLeave={() => setHovered((h) => (h === i ? null : h))}
          >
            <Photo k={c.image as PhotoKey} sizes="160px" className="category-thumb" />
            <h3 className="category-name font-display font-semibold">{c.name}</h3>
            <p className="category-line">
              {c.types && <b className="block font-medium text-white">{c.types}</b>}
              {c.line}
            </p>
          </li>
        ))}
      </ul>
      {/* Desktop cursor photo. Decorative: the rows carry all the text. */}
      <div ref={floater} aria-hidden className="category-floater">
        {categories.map((c, i) => (
          <Photo key={c.slug} k={c.image as PhotoKey} sizes="480px" className={cn('absolute inset-0 h-full w-full object-cover transition-opacity duration-[250ms]', hovered === i ? 'opacity-100' : 'opacity-0')}
          />
        ))}
      </div>
    </div>
  );
}
