'use client';

import { useEffect, useId, useRef } from 'react';
import { frameControl, sceneStore, type SceneLoader } from './scene-store';

type CanvasViewProps = {
  /**
   * Lazy import of the R3F component. Define it as a **module-level constant**:
   * ```ts
   * const loadHeroLogo = () => import('@/components/three/views/HeroLogo');
   * <CanvasView load={loadHeroLogo} />
   * ```
   * Only the first `load` is used; the view registers once per mount, so an inline
   * arrow function would not remount it, but keep loaders stable anyway.
   */
  load: SceneLoader;
  /** Props passed to the view. Keep them serialisable. Changes update the view without remounting it. */
  props?: Record<string, unknown>;
};

/**
 * Puts a 3D view into the global canvas while this component is mounted.
 * Renders nothing in the DOM: position the view with a `data-anchor` element and `useAnchor`.
 */
export function CanvasView({ load, props }: CanvasViewProps) {
  const id = useId();
  const loadRef = useRef(load);
  const key = JSON.stringify(props ?? {});
  const keyRef = useRef(key);

  // Register once per mount
  useEffect(() => {
    sceneStore.add({ id, load: loadRef.current, props: JSON.parse(keyRef.current) as Record<string, unknown> });
    return () => sceneStore.remove(id);
  }, [id]);

  // Props changed: update in place and draw a frame
  useEffect(() => {
    if (keyRef.current === key) return;
    keyRef.current = key;
    sceneStore.update(id, JSON.parse(key) as Record<string, unknown>);
    frameControl.request();
  }, [id, key]);

  return null;
}
