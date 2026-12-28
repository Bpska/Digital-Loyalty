'use client';

// One place that registers the GSAP core plugins every page needs: ScrollTrigger and useGSAP (04-MOTION.md → Foundations).
// Page-specific plugins load only where they are used (phase 4b, so each page ships only what it runs):
// `@/lib/gsap-land` (the pin-drop ease, CustomEase) and `@/lib/gsap-motion-path` (MotionPathPlugin).
// Import gsap and plugins from here, never from 'gsap' directly, so registration always runs.
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { useGSAP } from '@gsap/react';

if (typeof window !== 'undefined') {
  gsap.registerPlugin(ScrollTrigger, useGSAP);
  // Mobile address bars showing or hiding must not re-layout pinned sections mid-scroll.
  // Pinned sections also use svh heights (the `h-pin` utility in globals.css).
  // If phase 1 shows pin jitter on iOS Safari, test ScrollTrigger.normalizeScroll(true) there
  // only; it is deliberately not enabled globally.
  ScrollTrigger.config({ ignoreMobileResize: true });
  // Dev and QA scripts read trigger positions (scripts/qa-*.mjs)
  if (process.env.NODE_ENV !== 'production' || process.env.NEXT_PUBLIC_QA === '1') {
    (window as unknown as { ScrollTrigger?: typeof ScrollTrigger }).ScrollTrigger = ScrollTrigger;
  }
}

/**
 * Easing vocabulary (04-MOTION.md → Motion scale, phase 2.6). Use only these.
 * `entrance` for anything that arrives, `travel` for the cursor and long moves, `tab` for
 * tabs, segmented controls and disclosure, `scrub: 'none'` for anything tied to scroll position.
 */
export const ease = {
  entrance: 'expo.out',
  travel: 'power2.inOut',
  tab: 'power2.out',
  scrub: 'none',
  land: 'land',
} as const;

/**
 * The motion scale, in seconds (04-MOTION.md → Motion scale). Every tween and CSS transition
 * in the site takes its time from here or from the matching `--dur-*` variable in globals.css.
 * Ranges are the bounds; the value here is the default.
 */
export const motion = {
  /** Hover and press feedback: 120–180ms. Press scale 0.97 down, springs back in `pressUp` */
  hover: 0.15,
  pressDown: 0.09,
  pressUp: 0.16,
  pressScale: 0.97,
  /** Links draw their underline in 200ms */
  link: 0.2,
  /** Tabs, segmented controls, disclosure: 220–320ms with `ease.tab`; content moves 12px, never pops */
  tab: 0.3,
  tabShift: 12,
  /** State changes inside a demo: 300–450ms */
  beat: 0.4,
  /** The cursor crosses the demo in 0.55–0.9s (`ease.travel`); a press is 90ms down, 140ms up */
  cursorMin: 0.55,
  cursorMax: 0.9,
  cursorDown: 0.09,
  cursorUp: 0.14,
  /** One orchestrated section entrance: 600–800ms with `ease.entrance`, stagger ≤ 0.08s */
  entrance: 0.7,
  entranceStagger: 0.07,
  /** Pinned tours: scrub smoothing 0.6–0.8; label snap 0.25–0.45s; beats stay time-based */
  scrub: 0.7,
  snapMin: 0.25,
  snapMax: 0.45,
  /** The pin flight keeps its own, slower scrub and the time-based landing */
  flightScrub: 1.2,
} as const;

/**
 * Lenis wheel feel (04-MOTION.md → Motion scale). Chosen by measurement: a timed exponential
 * ease-out, so the first frame already moves and the settle is 1s long, whatever the display's
 * refresh rate. Touch scrolling stays native (`syncTouch: false`).
 */
export const lenisFeel = {
  duration: 1,
  easing: (t: number) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t)),
} as const;

/** Durations in seconds (kept for older call sites; prefer `motion`) */
export const duration = {
  control: motion.hover,
  entrance: motion.entrance,
  entranceShort: 0.6,
  entranceLong: 0.8,
} as const;

export { gsap, ScrollTrigger, useGSAP };
