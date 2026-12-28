'use client';

import { useEffect } from 'react';
import { ScrollTrigger } from '@/lib/gsap';

/**
 * Put once at the end of a page with pinned sections. Triggers are created by many components
 * (the header's theme triggers first of all); sorting by position then refreshing makes every
 * trigger below a pin account for the pin's spacing.
 */
export function RefreshTriggers() {
  useEffect(() => {
    ScrollTrigger.sort();
    ScrollTrigger.refresh();
  }, []);
  return null;
}
