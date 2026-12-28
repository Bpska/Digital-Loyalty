'use client';

import { ease, motion } from '@/lib/gsap';
import type { Point } from './Stage';

/*
 * Choreography helpers for <Stage> timelines (stageshow → Choreograph). Every move has a cause:
 * the pointer travels to a measured target, presses, and the screen answers.
 * Eases follow 04-MOTION.md: power2.inOut for travel, expo.out for entrances, no bounce.
 */

type TL = gsap.core.Timeline;
type Pos = number | string;

/** Glide the cursor (hotspot top-left) or a touch (centred) to a point */
export function moveTo(tl: TL, el: Element | null, p: Point, at: Pos, duration: number = 0.7, offset = { x: 0, y: 0 }) {
  if (!el) return tl;
  return tl.to(el, { x: p.x + offset.x, y: p.y + offset.y, duration: duration < 0.2 ? duration : Math.min(motion.cursorMax, Math.max(motion.cursorMin, duration)), ease: ease.travel }, at);
}

/** Place without travel (start of a loop) */
export function placeAt(tl: TL, el: Element | null, p: Point, at: Pos, offset = { x: 0, y: 0 }) {
  if (!el) return tl;
  return tl.set(el, { x: p.x + offset.x, y: p.y + offset.y }, at);
}

/** Cursor press: the glyph sinks and a ring opens (≥ .96 scale, 28px ring; taste-skill motion) */
export function press(tl: TL, cursor: Element | null, at: Pos) {
  if (!cursor) return tl;
  const glyph = cursor.querySelector('[data-cursor-glyph]');
  const ring = cursor.querySelector('[data-cursor-ring]');
  tl.to(glyph, { scale: 0.9, duration: motion.cursorDown, ease: ease.travel, transformOrigin: '0 0' }, at);
  tl.to(glyph, { scale: 1, duration: motion.cursorUp, ease: ease.travel }, `>`);
  if (ring) tl.fromTo(ring, { scale: 0.5, opacity: 0.9 }, { scale: 1.3, opacity: 0, duration: 0.45, ease: 'expo.out' }, at);
  return tl;
}

/** Touch: the disc appears, presses, the ring opens, then it lifts */
export function tap(tl: TL, touch: Element | null, at: Pos, hold = 0.25) {
  if (!touch) return tl;
  const dot = touch.querySelector('[data-touch-dot]');
  const ring = touch.querySelector('[data-touch-ring]');
  tl.to(touch, { opacity: 1, duration: 0.15, ease: 'power2.inOut' }, at);
  tl.fromTo(dot, { scale: 1 }, { scale: 0.86, duration: motion.cursorDown + 0.03, ease: ease.travel, yoyo: true, repeat: 1 }, `<0.1`);
  if (ring) tl.fromTo(ring, { scale: 0.6, opacity: 0.9 }, { scale: 1.25, opacity: 0, duration: 0.5, ease: 'expo.out' }, '<');
  tl.to(touch, { opacity: 0, duration: 0.2, ease: 'power2.inOut' }, `<${hold}`);
  return tl;
}

/** Roll a <Count> (or any element) between two numbers */
export function count(tl: TL, el: Element | null, from: number, to: number, at: Pos, duration = 0.8, format = (n: number) => Math.round(n).toLocaleString('en-IN')) {
  if (!el) return tl;
  const target = (el.matches('[data-count-value]') ? el : el.querySelector('[data-count-value]')) ?? el;
  const o = { v: from };
  return tl.fromTo(
    o,
    { v: from },
    {
      v: to,
      duration,
      ease: 'power2.inOut',
      // Never render ahead of time or lazily: several counts share one element
      immediateRender: false,
      lazy: false,
      onUpdate: () => {
        target.textContent = format(o.v);
      },
    },
    at,
  );
}

/** Set a number instantly (loop resets) */
export function setCount(tl: TL, el: Element | null, value: number, at: Pos, format = (n: number) => Math.round(n).toLocaleString('en-IN')) {
  if (!el) return tl;
  const target = (el.matches('[data-count-value]') ? el : el.querySelector('[data-count-value]')) ?? el;
  return tl.call(() => void (target.textContent = format(value)), undefined, at);
}

/** Type text into an element at ~16 characters a second, then hold */
export function typeText(tl: TL, el: Element | null, text: string, at: Pos, cps = 16) {
  if (!el) return tl;
  const o = { n: 0 };
  return tl.fromTo(
    o,
    { n: 0 },
    {
      n: text.length,
      duration: text.length / cps,
      ease: 'none',
      immediateRender: false,
      lazy: false,
      onUpdate: () => {
        el.textContent = text.slice(0, Math.round(o.n));
      },
    },
    at,
  );
}

/** Enter: rise and fade in (kept mounted, so exits animate too). A demo beat: 300–450ms */
export function enter(tl: TL, els: gsap.TweenTarget, at: Pos, y = 12, duration: number = motion.beat, stagger = 0) {
  return tl.fromTo(els, { autoAlpha: 0, y }, { autoAlpha: 1, y: 0, duration, ease: ease.entrance, stagger, immediateRender: false }, at);
}

/** Leave: fade out (with an optional drift) */
export function leave(tl: TL, els: gsap.TweenTarget, at: Pos, y = 0, duration: number = 0.3) {
  return tl.to(els, { autoAlpha: 0, y, duration, ease: ease.tab }, at);
}
