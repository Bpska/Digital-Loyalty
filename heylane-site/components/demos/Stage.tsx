'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Pause, Play } from 'lucide-react';
import { Icon } from '@/components/ui/Icon';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { gsap, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/cn';
import { registerStage } from './scheduler';

export type Point = { x: number; y: number; w: number; h: number };

export type StageContext = {
  /** The design-size box every child is drawn in */
  root: HTMLElement;
  /** The loop: paused, repeat -1. Add tweens to it and a `poster` label (see below). */
  tl: gsap.core.Timeline;
  compact: boolean;
  /** Elements inside the stage, scoped */
  q: (selector: string) => HTMLElement[];
  /** Centre and size of an element in design px (measured, never hard-coded) */
  at: (target: string | Element) => Point;
};

export type StageBuild = (ctx: StageContext) => void | (() => void);

type Size = { width: number; height: number };


/**
 * Beat boundaries: the moments when nothing in the loop is moving (the end of each busy stretch of
 * tweens, ignoring the empty spacer tweens used as padding). A demo only pauses and resumes at
 * these, so it never freezes or restarts mid-beat (docs/08 → Motion v2; 04-MOTION.md → Motion scale).
 */
function restPoints(tl: gsap.core.Timeline): number[] {
  const spans = tl
    .getChildren(false, true, false)
    .filter((c) => {
      const t = (c as gsap.core.Tween).targets?.()[0];
      // Spacers are tweens of a plain empty object; a real target is an element, an array or an object with keys
      return !(t && !(t instanceof Element) && !Array.isArray(t) && Object.keys(t as object).length === 0);
    })
    .map((c) => [c.startTime(), c.startTime() + c.duration()] as const)
    .filter(([a, b]) => b > a)
    .sort((a, b) => a[0] - b[0]);
  const rests = [0];
  let end = 0;
  for (const [a, b] of spans) {
    // A gap of 0.2s or more is a rest: stop at its start
    if (a - end >= 0.2 && end > 0) rests.push(end);
    end = Math.max(end, b);
  }
  rests.push(Math.min(end, tl.duration()));
  return [...new Set(rests.map((r) => Math.round(r * 1000) / 1000))].sort((a, b) => a - b);
}

const THRESHOLDS = Array.from({ length: 21 }, (_, i) => i / 20);

/**
 * The frame every product demo plays in (stageshow → Stage; docs/08-DIRECTION-V2.md → Motion v2).
 *
 * - Draws its children at a fixed design size and scales them to the box, so the UI keeps real
 *   spacing. `compact` is a second design (a redesign, not a squeeze) used below `compact.below`
 *   px of available width.
 * - Plays when at least 40% is in view; pauses out of view, under the pointer, while focus is
 *   inside, in a hidden tab, or when the visitor presses pause. At most two stages run at once
 *   (scheduler.ts).
 * - The timeline's `poster` label is the frame most people see: before it first plays, under
 *   reduced motion (it never plays then), and in screenshots. Playback starts from the poster,
 *   so the first visible change is the story continuing, never a jump.
 * - `fit="width"` (default): the box takes the design's aspect ratio. `fit="contain"`: size the
 *   box with CSS; the design is centred inside it.
 */
export function Stage({
  width,
  height,
  compact,
  label,
  build,
  children,
  className,
  fit = 'width',
  align = 'center',
  controlsClassName = 'right-3 bottom-3',
  tone = 'light',
  playback = true,
}: {
  width: number;
  height: number;
  compact?: Size & { below?: number };
  label: string;
  build: StageBuild;
  children: ReactNode | ((compact: boolean) => ReactNode);
  className?: string;
  fit?: 'width' | 'contain';
  /** Where a contained design sits when the box is wider or taller */
  align?: 'center' | 'start';
  controlsClassName?: string;
  /** The pause control's colours: on a light or a dark ground */
  tone?: 'light' | 'dark';
  /** false: a still frame that only scales (pinned tours drive their own beats) */
  playback?: boolean;
}) {
  const outer = useRef<HTMLElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const restsRef = useRef<number[]>([0]);
  const softRef = useRef<(() => void) | null>(null);
  const reduced = useReducedMotion();
  const [isCompact, setCompact] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [running, setRunning] = useState(false);
  const state = useRef({ ratio: 0, hover: false, focus: false, hidden: false, userPaused: false });
  const reg = useRef<ReturnType<typeof registerStage> | null>(null);

  const design = isCompact && compact ? compact : { width, height };
  const cw = compact?.width;
  const ch = compact?.height;
  const below = compact?.below ?? 600;

  // Scale to fit, and choose the compact design by available width
  useLayoutEffect(() => {
    const el = outer.current;
    const box = inner.current;
    if (!el || !box) return;
    const fitNow = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w) return;
      const useCompact = !!cw && !!ch && w < below;
      setCompact(useCompact);
      const d = useCompact && cw && ch ? { width: cw, height: ch } : { width, height };
      const s = fit === 'contain' && h ? Math.min(w / d.width, h / d.height) : w / d.width;
      const x = align === 'center' ? (w - d.width * s) / 2 : 0;
      const y = fit === 'contain' && align === 'center' ? (h - d.height * s) / 2 : 0;
      box.style.transform = `translate3d(${x}px, ${y}px, 0) scale(${s})`;
    };
    fitNow();
    const ro = new ResizeObserver(fitNow);
    ro.observe(el);
    return () => ro.disconnect();
  }, [cw, ch, below, width, height, fit, align]);

  // Build the loop for the current design
  useGSAP(
    () => {
      const root = inner.current;
      if (!root) return;
      const tl = gsap.timeline({ paused: true, repeat: -1 });
      const scale = () => root.getBoundingClientRect().width / root.offsetWidth || 1;
      const ctx: StageContext = {
        root,
        tl,
        compact: isCompact,
        q: (sel) => gsap.utils.toArray<HTMLElement>(sel, root),
        at: (target) => {
          const el = typeof target === 'string' ? root.querySelector(target) : target;
          if (!el) return { x: 0, y: 0, w: 0, h: 0 };
          const r = el.getBoundingClientRect();
          const o = root.getBoundingClientRect();
          const s = scale();
          return { x: (r.left - o.left + r.width / 2) / s, y: (r.top - o.top + r.height / 2) / s, w: r.width / s, h: r.height / s };
        },
      };
      const cleanup = build(ctx);
      const poster = tl.labels.poster ?? tl.duration();
      // Not suppressed: number rolls write through onUpdate, and the poster must show their result
      tl.seek(poster, false).pause();
      tlRef.current = tl;
      restsRef.current = restPoints(tl);
      if (!restsRef.current.some((r) => Math.abs(r - poster) < 0.02)) restsRef.current = [...restsRef.current, poster].sort((a, b) => a - b);
      if (!reduced && running) tl.play();
      return () => {
        if (typeof cleanup === 'function') cleanup();
        tl.kill();
        tlRef.current = null;
      };
    },
    { scope: inner, dependencies: [isCompact, reduced], revertOnUpdate: true },
  );

  // Register with the scheduler and watch visibility, hover, focus and the tab
  useEffect(() => {
    const el = outer.current;
    if (!el || reduced || !playback) return;
    const s = state.current;
    const r = registerStage((run) => setRunning(run));
    reg.current = r;
    const push = () => r.update(s.ratio, s.ratio >= 0.4 && !s.hover && !s.focus && !s.hidden && !s.userPaused);
    const io = new IntersectionObserver(
      ([e]) => {
        s.ratio = e?.isIntersecting ? e.intersectionRatio : 0;
        push();
      },
      { threshold: THRESHOLDS },
    );
    io.observe(el);
    const enter = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      s.hover = true;
      push();
    };
    const leave = () => {
      s.hover = false;
      push();
    };
    const focusIn = () => {
      s.focus = true;
      push();
    };
    const focusOut = (e: FocusEvent) => {
      if (el.contains(e.relatedTarget as Node | null)) return;
      s.focus = false;
      push();
    };
    const vis = () => {
      s.hidden = document.hidden;
      push();
    };
    el.addEventListener('pointerenter', enter);
    el.addEventListener('pointerleave', leave);
    el.addEventListener('focusin', focusIn);
    el.addEventListener('focusout', focusOut);
    document.addEventListener('visibilitychange', vis);
    return () => {
      io.disconnect();
      el.removeEventListener('pointerenter', enter);
      el.removeEventListener('pointerleave', leave);
      el.removeEventListener('focusin', focusIn);
      el.removeEventListener('focusout', focusOut);
      document.removeEventListener('visibilitychange', vis);
      r.dispose();
      reg.current = null;
      setRunning(false);
    };
  }, [reduced, playback]);

  // Play or hold. Holding for the visitor (pointer, focus, the pause button) lets the current beat
  // finish and stops at its end; holding because nobody can see it (off screen, hidden tab) stops
  // at once. Playing always starts on a beat boundary, never mid-beat.
  useEffect(() => {
    const tl = tlRef.current;
    if (!tl) return;
    const rests = restsRef.current;
    const stopSoft = () => {
      if (softRef.current) gsap.ticker.remove(softRef.current);
      softRef.current = null;
    };
    stopSoft();
    if (running && !reduced) {
      const dur = tl.duration();
      const t = tl.time();
      const atRest = rests.some((r) => Math.abs(r - t) < 0.03 || (r >= dur - 0.03 && t <= 0.03));
      if (tl.paused() && !atRest) {
        // Resume on the next boundary (the loop's end is its start)
        const next = rests.find((r) => r > t) ?? 0;
        tl.time(next >= dur - 0.001 ? 0 : next, true);
      }
      tl.play();
      return;
    }
    if (tl.paused()) return;
    const s = state.current;
    const visibleToVisitor = s.ratio >= 0.4 && !s.hidden;
    if (!visibleToVisitor || reduced) {
      tl.pause();
      return;
    }
    // Soft hold: run on to the next boundary (at most the length of one beat), then stop there
    const dur = tl.duration();
    const t0 = tl.time();
    const next = rests.find((r) => r > t0 + 0.02);
    const cycle = Math.floor(tl.totalTime() / dur);
    const target = next === undefined ? (cycle + 1) * dur : cycle * dur + next;
    const check = () => {
      if (tl.totalTime() >= target) {
        stopSoft();
        tl.pause();
        tl.totalTime(target, true);
      }
    };
    softRef.current = check;
    gsap.ticker.add(check);
    return stopSoft;
  }, [running, reduced]);

  const togglePause = () => {
    const next = !userPaused;
    setUserPaused(next);
    state.current.userPaused = next;
    // Re-push through the registration (the effect owns it)
    const s = state.current;
    reg.current?.update(s.ratio, s.ratio >= 0.4 && !s.hover && !s.focus && !s.hidden && !next);
  };

  const sizer: CSSProperties = fit === 'width' ? { aspectRatio: `${design.width} / ${design.height}` } : {};

  return (
    <figure ref={outer} aria-label={label} data-stage data-running={running || undefined} className={cn('relative m-0', className)} style={sizer}>
      <div aria-hidden className="absolute inset-0 overflow-hidden">
        <div ref={inner} className="absolute top-0 left-0 origin-top-left" style={{ width: design.width, height: design.height }}>
          {typeof children === 'function' ? children(isCompact) : children}
        </div>
      </div>
      {!reduced && playback && (
        <button
          type="button"
          onClick={togglePause}
          aria-pressed={userPaused}
          aria-label={userPaused ? 'Play demo' : 'Pause demo'}
          className={cn('demo-pause absolute z-20 grid size-11 place-items-center', controlsClassName)}
        >
          <span
            className={cn(
              'grid size-8 place-items-center rounded-full hl-press',
              tone === 'dark' ? 'bg-white/14 text-white hover:bg-white/24' : 'bg-ink/80 text-white hover:bg-ink',
            )}
          >
            <Icon icon={userPaused ? Play : Pause} size={18} className="size-3.5" />
          </span>
        </button>
      )}
    </figure>
  );
}
