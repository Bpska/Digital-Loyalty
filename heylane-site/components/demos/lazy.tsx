'use client';

import { useEffect, useRef, useState, type ComponentType } from 'react';
import type { CategorySlug } from '@/content/categories';
import { cn } from '@/lib/cn';

/**
 * Loads a demo's code only when its section is about one screen away (phase 4c), so a page's first
 * scripts do not include demo code it is not showing yet. Until then, a frame of exactly the demo's
 * size holds the place (the demo's own aspect ratio, so nothing moves when it arrives).
 * `eager` (the business hero) loads right after the first paint, when the browser is idle.
 */
function LazyDemo<P extends { className?: string }>({
  load,
  aspect,
  props,
  eager,
  frameClassName,
}: {
  load: () => Promise<ComponentType<P>>;
  /** Tailwind aspect classes of the demo's frame, including the compact design on narrow screens */
  aspect: string;
  props: P;
  eager?: boolean;
  /** Extra classes for the frame, e.g. a background that suits the section */
  frameClassName?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [Demo, setDemo] = useState<ComponentType<P> | null>(null);
  const [wanted, setWanted] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (eager) {
      const go = () => setWanted(true);
      const start = () => (typeof window.requestIdleCallback === 'function' ? window.requestIdleCallback(go, { timeout: 1500 }) : setTimeout(go, 300));
      if (document.readyState === 'complete') start();
      else window.addEventListener('load', start, { once: true });
      return () => window.removeEventListener('load', start);
    }
    if (!('IntersectionObserver' in window)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- old browsers without IntersectionObserver: load at once
      setWanted(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setWanted(true);
          io.disconnect();
        }
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [eager]);

  useEffect(() => {
    if (!wanted || Demo) return;
    let alive = true;
    load().then((C) => alive && setDemo(() => C));
    return () => {
      alive = false;
    };
  }, [wanted, Demo, load]);

  if (Demo) return <Demo {...props} />;
  return <div ref={ref} aria-hidden className={cn('relative m-0', aspect, props.className, frameClassName)} />;
}

const loadBilling = () => import('./business/BillingDemo').then((m) => m.BillingDemo);
const loadBusinessChat = () => import('./business/ChatDemo').then((m) => m.ChatDemo);
const loadChatPhone = () => import('./customer/ChatPhoneDemo').then((m) => m.ChatPhoneDemo);
const loadVibes = () => import('./customer/VibesDemo').then((m) => m.VibesDemo);
const loadSafety = () => import('./customer/SafetyPhoneDemo').then((m) => m.SafetyPhoneDemo);

type Cls = { className?: string };
type Place = Cls & { place?: CategorySlug };

export function BillingDemoLazy({ className, eager }: Cls & { eager?: boolean }) {
  return <LazyDemo load={loadBilling} props={{ className }} eager={eager} aspect="aspect-[800/500] max-[559px]:aspect-[358/690]" />;
}
export function ChatDemoLazy({ className }: Cls) {
  return <LazyDemo load={loadBusinessChat} props={{ className }} aspect="aspect-[720/470] max-[559px]:aspect-[358/612]" />;
}
export function ChatPhoneDemoLazy(props: Place) {
  return <LazyDemo load={loadChatPhone} props={props} aspect="aspect-[390/640]" />;
}
export function VibesDemoLazy(props: Place) {
  return <LazyDemo load={loadVibes} props={props} aspect="aspect-[390/800]" />;
}
export function SafetyPhoneDemoLazy(props: Cls) {
  return <LazyDemo load={loadSafety} props={props} aspect="aspect-[390/640]" />;
}
