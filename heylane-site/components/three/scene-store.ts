'use client';

import type { ComponentType } from 'react';

/**
 * Registry of 3D views rendered by the one global canvas.
 * Views are registered as lazy loaders, so `three` and R3F never enter a page's
 * main bundle: they load only when a page actually registers a view.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- each view has its own props
export type SceneLoader = () => Promise<{ default: ComponentType<any> }>;

export type SceneEntry = {
  id: string;
  load: SceneLoader;
  props: Record<string, unknown>;
};

const EMPTY: SceneEntry[] = [];
let entries: SceneEntry[] = [];
const listeners = new Set<() => void>();

function emit() {
  listeners.forEach((l) => l());
}

export const sceneStore = {
  add(entry: SceneEntry) {
    entries = [...entries.filter((e) => e.id !== entry.id), entry];
    emit();
  },
  /** Replace a view's props without remounting it */
  update(id: string, props: Record<string, unknown>) {
    let changed = false;
    entries = entries.map((e) => {
      if (e.id !== id) return e;
      changed = true;
      return { ...e, props };
    });
    if (changed) emit();
  },
  remove(id: string) {
    entries = entries.filter((e) => e.id !== id);
    emit();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  getSnapshot() {
    return entries;
  },
  getServerSnapshot(): SceneEntry[] {
    // Must be the same array every time (useSyncExternalStore caches by identity)
    return EMPTY;
  },
};

/**
 * When the canvas draws. The canvas uses `frameloop="never"` and renders from the GSAP
 * ticker, after Lenis has moved the page in the same tick, so the DOM and the 3D never
 * land a frame apart (REVIEW phase 0, item 1).
 */
let needsFrame = true;
const animating = new Set<string>();

export const frameControl = {
  /** Ask for one frame on the next tick (scroll, pointer, resize, a prop change) */
  request() {
    needsFrame = true;
  },
  /** A view that runs a time-based animation keeps the canvas drawing until it calls this with false */
  setAnimating(id: string, on: boolean) {
    if (on) animating.add(id);
    else animating.delete(id);
    needsFrame = true;
  },
  /** Called by the ticker: true when this tick should render, and clears the one-shot flag */
  consume() {
    const draw = needsFrame || animating.size > 0;
    needsFrame = false;
    return draw;
  },
};
