'use client';

import dynamic from 'next/dynamic';
import { Component, useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { canRenderWebGL } from '@/lib/webgl';
import { sceneStore } from './scene-store';

const SceneCanvas = dynamic(() => import('./SceneCanvas'), { ssr: false, loading: () => null });

/** A failed WebGL context must never take the page down: drop the canvas and keep the 2D fallbacks. */
class CanvasBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch() {
    document.documentElement.classList.remove('has-3d');
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/**
 * The one global 3D canvas (04-MOTION.md → Architecture).
 * - Mounts nothing until a page registers a view with <CanvasView>, so pages without 3D
 *   pay nothing.
 * - Waits for the browser to be idle after load, so the hero text paints first (LCP).
 */
export function GlobalCanvas() {
  const entries = useSyncExternalStore(sceneStore.subscribe, sceneStore.getSnapshot, sceneStore.getServerSnapshot);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (ready || entries.length === 0) return;
    // No WebGL, or software-only WebGL: never mount the canvas, the flat logo and 2D pin stay
    if (!canRenderWebGL()) return;
    let idleId: number | undefined;
    let timeoutId: ReturnType<typeof setTimeout> | undefined;
    const start = () => {
      if ('requestIdleCallback' in window) idleId = window.requestIdleCallback(() => setReady(true), { timeout: 2000 });
      else timeoutId = setTimeout(() => setReady(true), 200);
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      if (idleId !== undefined) window.cancelIdleCallback(idleId);
      if (timeoutId !== undefined) clearTimeout(timeoutId);
    };
  }, [ready, entries.length]);

  if (!ready || entries.length === 0) return null;
  return (
    <CanvasBoundary>
      <SceneCanvas entries={entries} />
    </CanvasBoundary>
  );
}
