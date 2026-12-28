'use client';

import { useFrame, useThree } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BufferGeometry, Float32BufferAttribute, type LineLoop } from 'three';
import { useAnchor } from '../useAnchor';

/**
 * Dev-only view for /dev/kit: draws a 1-world-unit outline exactly over a DOM anchor,
 * which proves the pixel camera and anchor maths line up. Not used on real pages.
 */
export default function AnchorOutline({ anchor = 'kit-anchor', color = '#F5B321' }: { anchor?: string; color?: string }) {
  const a = useAnchor(anchor);
  const line = useRef<LineLoop>(null);
  const size = useThree((s) => s.size);
  const geometry = useMemo(() => {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
    return g;
  }, []);

  useFrame(() => {
    const l = line.current;
    if (!l || !a.rect.current.ready) return;
    const w = a.world(size.width, size.height);
    l.position.set(w.x, w.y, 0);
    l.scale.set(w.width, w.height, 1);
  });

  return (
    <lineLoop ref={line} geometry={geometry}>
      <lineBasicMaterial color={color} />
    </lineLoop>
  );
}
