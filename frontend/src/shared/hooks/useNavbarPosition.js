import { useState, useEffect, useCallback } from 'react';

export const NAVBAR_POSITION_KEY = 'heylane_navbar_position';
const NAVBAR_POSITION_EVENT = 'heylane_navbar_position_changed';

export function getStoredNavbarPosition() {
  if (typeof window === 'undefined') return 'top';
  try {
    const val = localStorage.getItem(NAVBAR_POSITION_KEY);
    return val === 'side' ? 'side' : 'top';
  } catch {
    return 'top';
  }
}

export function setStoredNavbarPosition(position) {
  const next = position === 'side' ? 'side' : 'top';
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(NAVBAR_POSITION_KEY, next);
      window.dispatchEvent(new Event(NAVBAR_POSITION_EVENT));
      window.dispatchEvent(new Event('storage'));
    } catch {}
  }
  return next;
}

export function useNavbarPosition() {
  const [navbarPosition, setNavbarPositionState] = useState(getStoredNavbarPosition);

  useEffect(() => {
    const sync = () => {
      setNavbarPositionState(getStoredNavbarPosition());
    };
    window.addEventListener(NAVBAR_POSITION_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(NAVBAR_POSITION_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const setNavbarPosition = useCallback((nextPos) => {
    const normalized = setStoredNavbarPosition(nextPos);
    setNavbarPositionState(normalized);
  }, []);

  return [navbarPosition, setNavbarPosition];
}
