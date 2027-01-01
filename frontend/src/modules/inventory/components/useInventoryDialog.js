import { useCallback, useEffect, useRef } from 'react';
import { useRightSlideExit } from '@/shared/hooks/useRightSlideExit';

export function useInventoryDialog(open, setOpen, mayClose) {
  const { panelRef, close: slideOut } = useRightSlideExit(() => setOpen(false));
  const check = useRef(mayClose);
  check.current = mayClose;
  const close = useCallback((...args) => { if (!check.current || check.current()) slideOut(...args); }, [slideOut]);
  useEffect(() => {
    if (!open) return;
    const trigger = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const panel = panelRef.current;
    panel?.querySelector('input[type="text"]')?.focus({ preventScroll: true });
    const onKey = event => {
      if (event.key === 'Escape') { event.preventDefault(); close(); }
      if (event.key !== 'Tab' || !panel) return;
      const controls = [...panel.querySelectorAll('button:not(:disabled), input:not(:disabled), textarea:not(:disabled), select:not(:disabled)')].filter(element => element.getClientRects().length);
      const first = controls[0]; const last = controls.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus({ preventScroll: true }); }
      else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus({ preventScroll: true }); }
    };
    document.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = previousOverflow; document.removeEventListener('keydown', onKey); trigger?.focus?.({ preventScroll: true }); };
  }, [open, setOpen, close]);
  return { panelRef, close };
}
