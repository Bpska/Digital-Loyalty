'use client';

import { Canvas, useThree } from '@react-three/fiber';
import { Suspense, useEffect, useLayoutEffect, useState, type ComponentType } from 'react';
import { NeutralToneMapping, type PerspectiveCamera } from 'three';
import type Lenis from 'lenis';
import { useMotion } from '@/components/motion/MotionProvider';
import { gsap } from '@/lib/gsap';
import { flight } from './flight';
import { frameControl, type SceneEntry } from './scene-store';

/** Field of view for the pixel camera (04-MOTION.md) */
export const PIXEL_FOV = 30;

/**
 * Keeps the camera at the distance where the z = 0 plane maps 1 world unit to 1 CSS px:
 * z = (h / 2) / tan(fov / 2). DOM rects then convert directly to world positions.
 */
function PixelCamera() {
  const get = useThree((s) => s.get);
  const height = useThree((s) => s.size.height);
  useLayoutEffect(() => {
    const camera = get().camera as PerspectiveCamera;
    camera.fov = PIXEL_FOV;
    camera.position.set(0, 0, height / 2 / Math.tan((PIXEL_FOV * Math.PI) / 360));
    camera.near = 1;
    camera.far = camera.position.z * 4;
    camera.updateProjectionMatrix();
    frameControl.request();
  }, [get, height]);
  return null;
}

/**
 * Renders from the GSAP ticker instead of R3F's own requestAnimationFrame.
 * Lenis is added to the ticker first (MotionProvider), so by the time this runs the page
 * has already scrolled for this tick: the DOM and the 3D move in the same frame.
 * A frame is drawn only when something changed: Lenis or native scroll, pointer (desktop),
 * resize, or a view that reports it is animating (`frameControl.setAnimating`).
 */
function TickerDriver({ lenis }: { lenis: Lenis | null }) {
  const advance = useThree((s) => s.advance);

  useEffect(() => {
    // Draw only while a 3D view can be on screen: from the top of the page to one screen past the
    // end of the pinned section (the pin's exit). Beyond that the canvas is idle, so the Lenis
    // tail and every demo below never pay for a render (phase 2.7 → fix 4). Before the first
    // measure (geo.version 0) there is no limit.
    const inRange = (y: number) => flight.geo.version === 0 || y <= flight.geo.pinEnd + window.innerHeight;
    let lastY = window.scrollY;
    // A scroll under 0.5 px moves nothing visible: skip the frame
    const moved = (y: number) => {
      if (Math.abs(y - lastY) < 0.5) return;
      lastY = y;
      if (inRange(y)) frameControl.request();
    };
    const request = () => frameControl.request();
    const offLenis = lenis?.on('scroll', () => moved(window.scrollY));
    window.addEventListener('resize', request);
    const fine = window.matchMedia('(pointer: fine)');
    const onPointer = () => {
      if (inRange(window.scrollY)) frameControl.request();
    };
    if (fine.matches) window.addEventListener('pointermove', onPointer, { passive: true });

    // Catch-all for scrolling Lenis doesn't drive (native touch, reduced motion):
    // compare scrollY once per tick. Reading scrollY does not force layout.
    const tick = (time: number) => {
      moved(window.scrollY);
      if (frameControl.consume() && inRange(window.scrollY)) advance(time);
    };
    gsap.ticker.add(tick);
    frameControl.request();

    return () => {
      gsap.ticker.remove(tick);
      offLenis?.();
      window.removeEventListener('resize', request);
      window.removeEventListener('pointermove', onPointer);
    };
  }, [advance, lenis]);

  return null;
}

/** Loads a registered view's module, then renders it. */
function View({ entry }: { entry: SceneEntry }) {
  const { load, props } = entry;
  const [view, setView] = useState<{ C: ComponentType<Record<string, unknown>> } | null>(null);
  useEffect(() => {
    let alive = true;
    load().then((m) => {
      if (!alive) return;
      setView({ C: m.default });
      frameControl.request();
    });
    return () => {
      alive = false;
    };
  }, [load]);
  if (!view) return null;
  const { C } = view;
  return <C {...props} />;
}

export default function SceneCanvas({ entries }: { entries: SceneEntry[] }) {
  // Read outside <Canvas>: R3F runs its own reconciler
  const { lenis } = useMotion();
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 z-40">
      <Canvas
        frameloop="never"
        // DPR capped at 1.5 (CLAUDE.md → Performance)
        dpr={[1, 1.5]}
        gl={{ antialias: true, alpha: true, powerPreference: 'high-performance', toneMapping: NeutralToneMapping, toneMappingExposure: 1.25 }}
        camera={{ fov: PIXEL_FOV, near: 1, far: 10000, position: [0, 0, 1000] }}
        eventSource={typeof document !== 'undefined' ? document.body : undefined}
        eventPrefix="client"
        style={{ pointerEvents: 'none' }}
        onCreated={({ gl }) => {
          // A lost context (memory pressure, GPU reset) shows the flat logo again instead of a frozen frame
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            document.documentElement.classList.remove('has-3d');
          });
        }}
      >
        <PixelCamera />
        <TickerDriver lenis={lenis} />
        <Suspense fallback={null}>
          {entries.map((e) => (
            <View key={e.id} entry={e} />
          ))}
        </Suspense>
      </Canvas>
    </div>
  );
}
