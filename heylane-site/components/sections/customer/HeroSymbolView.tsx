'use client';

import { CanvasView } from '@/components/three/CanvasView';

// Module-level loader: stable identity (CanvasView registers once per mount)
const loadHeroSymbol = () => import('@/components/three/views/HeroSymbol');

/** Registers the hero symbol and pin with the global canvas. Renders nothing in the DOM. */
export function HeroSymbolView() {
  return <CanvasView load={loadHeroSymbol} />;
}
