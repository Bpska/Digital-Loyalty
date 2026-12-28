import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Returns a debounced copy of `value` that only updates after `delayMs` of inactivity.
 * Ideal for search inputs to prevent hammering API endpoints on every keystroke.
 */
export function useDebouncedValue(value, delayMs = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}

/**
 * Returns a stable debounced callback function.
 */
export function useDebouncedCallback(callback, delayMs = 300) {
  const callbackRef = useRef(callback);
  const timerRef = useRef(null);

  useEffect(() => {
    callbackRef.current = callback;
  }, [callback]);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  return useCallback(
    (...args) => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        callbackRef.current?.(...args);
      }, delayMs);
    },
    [delayMs]
  );
}

export default useDebouncedValue;
