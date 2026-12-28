'use client';

import { CanvasView } from '@/components/three/CanvasView';

const loadOutline = () => import('@/components/three/views/AnchorOutline');

/** Proves the global canvas and the anchor system: a gold WebGL outline sits exactly on the dashed box. */
export function AnchorDemo() {
  return (
    <>
      <div
        data-anchor="kit-anchor"
        className="flex h-48 w-full max-w-md items-center justify-center rounded-card border border-dashed border-ink-3 text-label text-ink-2"
      >
        data-anchor=&quot;kit-anchor&quot;
      </div>
      <CanvasView load={loadOutline} props={{ anchor: 'kit-anchor' }} />
    </>
  );
}
