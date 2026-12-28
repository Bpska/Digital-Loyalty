'use client';

import { useEffect, useMemo, useRef } from 'react';
import { ScrollTrigger } from '@/lib/gsap';

export type AnchorRect = {
  /** Position in page coordinates (document space), CSS px */
  pageLeft: number;
  pageTop: number;
  width: number;
  height: number;
  ready: boolean;
};

export type ScreenRect = { left: number; top: number; width: number; height: number };

export type Anchor = {
  /** Cached page rect. Measured on mount, resize and ScrollTrigger refresh only. */
  rect: { readonly current: AnchorRect };
  /** Screen rect for the current scroll position. No layout reads. */
  screen(scrollY?: number, scrollX?: number): ScreenRect;
  /**
   * Centre of the anchor in world units for the pixel camera
   * (x right, y up, origin at the viewport centre).
   */
  world(viewportWidth: number, viewportHeight: number, scrollY?: number): { x: number; y: number; width: number; height: number };
  /** Force a re-measure, e.g. after a layout change you caused */
  measure(): void;
};

/**
 * Tracks a DOM element marked `data-anchor="<name>"` (04-MOTION.md → Architecture).
 * Never calls getBoundingClientRect per frame: it caches the page rect and derives
 * the screen position from the current scroll.
 */
export function useAnchor(name: string): Anchor {
  const rect = useRef<AnchorRect>({ pageLeft: 0, pageTop: 0, width: 0, height: 0, ready: false });

  const measure = useMemo(
    () => () => {
      const el = document.querySelector<HTMLElement>(`[data-anchor="${name}"]`);
      if (!el) {
        rect.current = { ...rect.current, ready: false };
        return;
      }
      const r = el.getBoundingClientRect();
      rect.current = {
        pageLeft: r.left + window.scrollX,
        pageTop: r.top + window.scrollY,
        width: r.width,
        height: r.height,
        ready: true,
      };
    },
    [name],
  );

  useEffect(() => {
    measure();
    const el = document.querySelector<HTMLElement>(`[data-anchor="${name}"]`);
    const ro = new ResizeObserver(() => measure());
    if (el) ro.observe(el);
    ro.observe(document.documentElement);
    ScrollTrigger.addEventListener('refresh', measure);
    window.addEventListener('resize', measure);
    return () => {
      ro.disconnect();
      ScrollTrigger.removeEventListener('refresh', measure);
      window.removeEventListener('resize', measure);
    };
  }, [name, measure]);

  return useMemo<Anchor>(
    () => ({
      rect,
      measure,
      screen(scrollY = window.scrollY, scrollX = window.scrollX) {
        const r = rect.current;
        return { left: r.pageLeft - scrollX, top: r.pageTop - scrollY, width: r.width, height: r.height };
      },
      world(vw, vh, scrollY = window.scrollY) {
        const r = rect.current;
        const top = r.pageTop - scrollY;
        const left = r.pageLeft - window.scrollX;
        return { x: left + r.width / 2 - vw / 2, y: vh / 2 - (top + r.height / 2), width: r.width, height: r.height };
      },
    }),
    [measure],
  );
}
