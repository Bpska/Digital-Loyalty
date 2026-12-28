import { gsap } from 'gsap';
import { getLogoSvg, glyphBounds, type LogoVariant, type LogoTheme } from './svg';
export { getLogoSvg, BRAND, VIEWBOXES } from './svg';
export type { LogoVariant, LogoTheme } from './svg';

export interface AnimationOptions {
  variant?: LogoVariant;
  theme?: LogoTheme;
  /** Total duration at playbackRate=1. Range 0.6–3 seconds. Default 1.2. */
  duration?: number;
  autoplay?: boolean;
  reducedMotion?: 'system' | 'always' | 'never';
  idPrefix?: string;
  onComplete?: () => void;
  onUpdate?: (progress: number) => void;
}
export interface HeyLaneController {
  readonly svg: SVGSVGElement;
  readonly duration: number;
  readonly reducedMotion: boolean;
  play(): void;
  replay(): void;
  pause(): void;
  /** Set a normalized frame, pause, and suppress completion callbacks. */
  seek(progress: number): void;
  /** Show the approved final artwork and notify completion once per run. */
  finish(): void;
  setPlaybackRate(rate: number): void;
  destroy(): void;
}
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));
function finite(value: number, label: string) {
  if (!Number.isFinite(value)) throw new TypeError(`${label} must be a finite number`);
  return value;
}

/** Browser-only controller. All queries and animation changes stay inside this instance. */
export function createHeyLaneAnimation(container: HTMLElement, options: AnimationOptions = {}): HeyLaneController {
  const win = container.ownerDocument.defaultView;
  if (!win) throw new Error('HeyLane animation requires a browser document.');
  const duration = clamp(finite(options.duration ?? 1.2, 'duration'), .6, 3);
  const original = Array.from(container.childNodes);
  container.innerHTML = getLogoSvg(options);
  const svg = container.querySelector('svg')!;
  const motionQuery = win.matchMedia('(prefers-reduced-motion: reduce)');
  const isReduced = () => options.reducedMotion === 'always' ||
    (options.reducedMotion !== 'never' && motionQuery.matches);
  let disposed = false;
  let complete = false;
  let playbackRate = 1;
  const notify = () => {
    if (!disposed && !complete) { complete = true; options.onComplete?.(); }
  };
  const clips = Array.from(svg.querySelectorAll('[clip-path]')).map(node => ({ node, value: node.getAttribute('clip-path')! }));
  let finalAppearance = false;
  const emit = () => {
    if (disposed) return;
    const final = timeline.progress() >= 1;
    if (final !== finalAppearance) {
      clips.forEach(({node, value}) => final ? node.removeAttribute('clip-path') : node.setAttribute('clip-path', value));
      finalAppearance = final;
    }
    if (final) {
      svg.querySelectorAll('[data-hl-letter]').forEach(node => node.removeAttribute('transform'));
      svg.querySelectorAll<SVGElement>('[data-hl-letter], [data-hl-symbol], [data-hl-descriptor]').forEach(node => node.style.removeProperty('opacity'));
    }
    options.onUpdate?.(timeline.progress());
  };
  const timeline = gsap.timeline({ paused: true, onComplete: notify, onUpdate: emit });
  const clock = { t: 0 };
  // An explicit clock gives all variants the same 1.2-second baseline timeline.
  timeline.to(clock, { t: 1, duration: 1.2, ease: 'none' }, 0);
  const ribbon = svg.querySelector('[data-hl-symbol]');
  const ribbonClip = svg.querySelector('[data-hl-symbol-clip]');
  if (ribbon && ribbonClip) {
    timeline.fromTo(ribbonClip, { attr: { width: 0 } },
      { attr: { width: 550 }, duration: .55, ease: 'power2.inOut' }, .04);
    timeline.fromTo(ribbon, { opacity: 0 }, { opacity: 1, duration: .18, ease: 'none' }, .04);
  }
  svg.querySelectorAll('[data-hl-letter]').forEach((letter) => {
    const i = Number(letter.getAttribute('data-hl-letter'));
    const [, top, , bottom] = glyphBounds[i];
    const clip = svg.querySelector(`[data-hl-letter-clip="${i}"]`)!;
    const start = (options.variant === 'wordmark' ? .08 : .22) + i * .045;
    // Reveal filled paths with clip rectangles; no stroke is drawn over the logo.
    timeline.fromTo(clip, { attr: { y: bottom + 2, height: 0 } },
      { attr: { y: top - 2, height: bottom - top + 4 }, duration: .43, ease: 'power3.out' }, start);
    timeline.fromTo(letter, { opacity: 0, attr: { transform: 'translate(0 10)' } },
      { opacity: 1, attr: { transform: 'translate(0 0)' }, duration: .43, ease: 'power3.out' }, start);
  });
  const descriptor = svg.querySelector('[data-hl-descriptor]');
  if (descriptor) timeline.fromTo(descriptor, { opacity: 0 }, { opacity: 1, duration: .22, ease: 'power1.out' }, .72);
  timeline.timeScale(1.2 / duration);
  timeline.progress(0, true);

  const controller: HeyLaneController = {
    svg, duration,
    get reducedMotion() { return isReduced(); },
    play() {
      if (disposed) return;
      if (isReduced()) { controller.finish(); return; }
      if (timeline.progress() >= 1) { controller.replay(); return; }
      timeline.play();
    },
    replay() {
      if (disposed) return;
      complete = false;
      if (isReduced()) { controller.finish(); return; }
      timeline.restart();
    },
    pause() { if (!disposed) timeline.pause(); },
    seek(progress) {
      if (disposed) return;
      timeline.pause().progress(clamp(finite(progress, 'progress'), 0, 1), true);
      if (progress < 1) complete = false;
      emit();
    },
    finish() {
      if (disposed) return;
      timeline.pause().progress(1, true); emit(); notify();
    },
    setPlaybackRate(rate) {
      if (disposed) return;
      playbackRate = clamp(finite(rate, 'playbackRate'), .25, 3);
      timeline.timeScale(1.2 / duration * playbackRate);
    },
    destroy() {
      if (disposed) return;
      disposed = true; timeline.kill(); motionQuery.removeEventListener('change', onMotionChange);
      if (svg.parentNode === container) container.replaceChildren(...original);
    },
  };
  function onMotionChange() { if (isReduced()) controller.finish(); }
  motionQuery.addEventListener('change', onMotionChange);
  queueMicrotask(() => {
    if (disposed) return;
    if (isReduced()) controller.finish();
    else if (options.autoplay !== false) controller.play();
  });
  return controller;
}
