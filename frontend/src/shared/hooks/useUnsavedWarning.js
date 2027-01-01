import { useContext, useEffect, useRef, useState } from 'react';
import { UNSAFE_NavigationContext } from 'react-router-dom';

export const UNSAVED_MESSAGE = 'You have unsaved changes or photos. Leave without saving?';

// Set while a form holds unsaved work. Read by the Back-button listener below.
let pending = 0;
let pageIndex = 0;
let restoring = false;

if (typeof window !== 'undefined') {
  // Registered when the app loads, ahead of the router, so Back can be stopped before the page changes.
  window.addEventListener('popstate', (event) => {
    if (restoring) {
      restoring = false;
      event.stopImmediatePropagation();
      return;
    }
    if (!pending || window.confirm(UNSAVED_MESSAGE)) return;
    event.stopImmediatePropagation();
    const moved = pageIndex - (event.state?.idx ?? pageIndex - 1);
    restoring = true;
    window.history.go(moved || 1);
  });
}

/** Asks before unsaved work is lost: closing the tab, the Back button, or opening another page. */
export function useUnsavedWarning(dirty) {
  const { navigator } = useContext(UNSAFE_NavigationContext);
  const live = useRef(dirty);
  live.current = dirty;
  useEffect(() => {
    if (!dirty) return undefined;
    pending += 1;
    pageIndex = window.history.state?.idx ?? 0;
    const beforeUnload = (event) => { event.preventDefault(); event.returnValue = ''; };
    window.addEventListener('beforeunload', beforeUnload);
    const push = navigator.push;
    // live is read here so a form that has just saved can navigate away without a question.
    navigator.push = (...args) => { if (!live.current || window.confirm(UNSAVED_MESSAGE)) push.apply(navigator, args); };
    return () => {
      pending -= 1;
      window.removeEventListener('beforeunload', beforeUnload);
      navigator.push = push;
    };
  }, [dirty, navigator]);
  return live;
}

/** For dialogs: closes at once when nothing was entered, otherwise asks first. */
export const confirmDiscard = (dirty) => !dirty || window.confirm(UNSAVED_MESSAGE);

/**
 * Tracks whether anything was entered in a form. Put onChange on the form (file inputs included),
 * call mark() for button-driven edits, saved() after saving, and mayClose() before discarding.
 */
export function useFormGuard(open = true) {
  const [touched, setTouched] = useState(false);
  useEffect(() => { if (!open) setTouched(false); }, [open]);
  const live = useUnsavedWarning(open && touched);
  return {
    onChange: () => setTouched(true),
    mark: () => setTouched(true),
    saved: () => { live.current = false; setTouched(false); },
    mayClose: () => confirmDiscard(live.current),
  };
}
