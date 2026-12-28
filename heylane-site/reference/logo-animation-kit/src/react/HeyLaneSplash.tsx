'use client';
import { useEffect, useState, type ReactNode } from 'react';
import { HeyLaneLogo } from './HeyLaneLogo';

export interface HeyLaneSplashProps {
  ready: boolean;
  children: ReactNode;
  error?: string;
  onRetry?: () => void;
  /** Default false: do not delay a ready application for the animation. */
  waitForAnimation?: boolean;
}
/** The application owns initialization, authentication and error handling. */
export function HeyLaneSplash({ ready, children, error, onRetry, waitForAnimation = false }: HeyLaneSplashProps) {
  const [motionDone, setMotionDone] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!error && ready && (motionDone || !waitForAnimation)) setDismissed(true);
  }, [ready, motionDone, waitForAnimation, error]);
  useEffect(() => {
    if (dismissed || ready || error) return;
    const timer = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(timer);
  }, [dismissed, ready, error]);
  if (dismissed) return <>{children}</>;
  return <section aria-label="Opening HeyLane" style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: '#fff', padding: 24, boxSizing: 'border-box', color: '#000' }}>
    <div style={{ width: 'min(100%, 540px)', textAlign: 'center' }}>
      <HeyLaneLogo onComplete={() => setMotionDone(true)} />
      {error ? <div role="alert"><p>{error}</p>{onRetry && <button type="button" onClick={() => { setSlow(false); onRetry(); }}>Try again</button>}</div>
        : <p role="status" aria-live="polite" style={{ font: '14px system-ui', marginTop: 28, color: '#58665f' }}>
          {slow ? 'Taking longer than expected. Please check your connection.' : 'Opening HeyLane…'}
        </p>}
    </div>
  </section>;
}
