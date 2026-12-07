import { useCallback, useEffect, useRef } from 'react';

// Keep the panel mounted until it has returned offscreen, including mid-entrance closes.
export function useRightSlideExit(onClosed) {
  const panelRef = useRef(null);
  const callbackRef = useRef(onClosed);
  callbackRef.current = onClosed;
  const pendingRef = useRef(null);
  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      pendingRef.current?.forEach(animation => animation.cancel());
      pendingRef.current = null;
    };
  }, []);

  const close = useCallback(afterClosed => {
    if (pendingRef.current) return;
    const finish = () => {
      if (!mountedRef.current) return;
      pendingRef.current = null;
      callbackRef.current?.();
      if (typeof afterClosed === 'function') afterClosed();
    };
    const panel = panelRef.current;
    if (!panel?.animate || window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finish(); return; }
    const style = getComputedStyle(panel);
    const transform = style.transform === 'none' ? 'translateX(0)' : style.transform;
    const currentX = style.transform === 'none' ? 0 : new DOMMatrixReadOnly(style.transform).m41;
    const destination = window.innerWidth - panel.getBoundingClientRect().left + currentX + 16;
    const timing = { duration: 320, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'forwards' };
    panel.dataset.rightSlideClosing = 'true';
    panel.inert = true;
    const animations = [panel.animate([{ transform, opacity: style.opacity }, { transform: `translateX(${destination}px)`, opacity: 0 }], timing)];
    animations[0].id = 'business-panel-exit-right';
    const overlay = panel.parentElement;
    if (overlay && getComputedStyle(overlay).position === 'fixed') {
      animations.push(overlay.animate([{ backgroundColor: getComputedStyle(overlay).backgroundColor, backdropFilter: getComputedStyle(overlay).backdropFilter }, { backgroundColor: 'transparent', backdropFilter: 'blur(0px)' }], timing));
    }
    pendingRef.current = animations;
    Promise.allSettled(animations.map(animation => animation.finished)).then(finish);
  }, []);
  return { panelRef, close };
}
