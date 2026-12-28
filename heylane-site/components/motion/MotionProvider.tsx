'use client';

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type Lenis from 'lenis';

type MotionContextValue = {
  /** true when the visitor prefers reduced motion. Animations must show their final state. */
  reduced: boolean;
  /** Smooth-scroll instance; null with reduced motion, before mount, or on touch-only scrolling */
  lenis: Lenis | null;
};

const MotionContext = createContext<MotionContextValue>({ reduced: false, lenis: null });

export function useMotion() {
  return useContext(MotionContext);
}

/** true when the visitor prefers reduced motion. Server render assumes false. */
export function useReducedMotion() {
  return useContext(MotionContext).reduced;
}

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

export function MotionProvider({ children }: { children: ReactNode }) {
  const [reduced, setReduced] = useState(false);
  const [lenis, setLenis] = useState<Lenis | null>(null);

  // Track the reduced-motion preference live
  useEffect(() => {
    const mq = window.matchMedia(REDUCED_QUERY);
    const update = () => setReduced(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  // Lenis smooth scroll, driven by the GSAP ticker (04-MOTION.md → Foundations).
  // Lenis and GSAP are imported here, after mount, so pages that need neither for their own content
  // (legal pages) never parse them before first paint, and the rest share the page's own chunk.
  useEffect(() => {
    if (reduced) return;
    let cancelled = false;
    let cleanup = () => {};
    Promise.all([import('lenis'), import('@/lib/gsap')]).then(([{ default: LenisCtor }, { gsap, lenisFeel, ScrollTrigger }]) => {
      if (cancelled) return;
      // QA only (builds with NEXT_PUBLIC_QA=1): ?lenis=lerp compares the old setting, for the phase 2.6 numbers
      const qaLerp = process.env.NEXT_PUBLIC_QA === '1' && new URLSearchParams(window.location.search).get('lenis') === 'lerp';
      const instance = new LenisCtor({
        ...(qaLerp ? { lerp: 0.1 } : lenisFeel),
        smoothWheel: true,
        // Touch scrolling stays native on mobile
        syncTouch: false,
        anchors: { offset: 0 },
      });
      instance.on('scroll', ScrollTrigger.update);
      const tick = (time: number) => instance.raf(time * 1000);
      // prioritize = true: Lenis always runs first in the tick, before ScrollTrigger scrubs
      // and before the 3D canvas renders (components/three/SceneCanvas.tsx)
      gsap.ticker.add(tick, false, true);
      gsap.ticker.lagSmoothing(0);
      // Dev and QA scripts (scripts/qa-*.mjs) drive scrolling through Lenis
      if (process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_QA === '1') {
        (window as unknown as { __lenis?: Lenis }).__lenis = instance;
      }
      setLenis(instance);
      cleanup = () => {
        gsap.ticker.remove(tick);
        // Restore GSAP's default lag smoothing so hot reloads don't leave it off
        gsap.ticker.lagSmoothing(500, 33);
        instance.destroy();
        setLenis(null);
      };
    });
    return () => {
      cancelled = true;
      cleanup();
    };
  }, [reduced]);

  // Recalculate triggers once fonts have loaded and changed line lengths
  useEffect(() => {
    document.fonts?.ready
      .then(() => import('@/lib/gsap'))
      .then(({ ScrollTrigger }) => ScrollTrigger.refresh())
      .catch(() => {});
  }, []);

  return <MotionContext.Provider value={{ reduced, lenis }}>{children}</MotionContext.Provider>;
}
