'use client';

import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

/** Design size of the phone, CSS px (03-DESIGN.md → Components) */
export const PHONE_W = 390;
export const PHONE_H = 800;
/** Bezel; the screen is 362 × 772 */
export const PHONE_BEZEL = 14;
export const SCREEN_W = PHONE_W - PHONE_BEZEL * 2;
export const SCREEN_H = PHONE_H - PHONE_BEZEL * 2;

/**
 * A 390 × 800 phone, scaled to fit its box (contain, centred). Size the box with CSS;
 * the phone never reflows, it only scales, so the app UI keeps real spacing.
 * `screen` content is absolutely positioned inside the 362 × 772 screen.
 */
export function Phone({ children, className, label }: { children: ReactNode; className?: string; label: string }) {
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (!w || !h) return;
      const s = Math.min(w / PHONE_W, h / PHONE_H);
      el.style.setProperty('--phone-s', String(s));
      el.style.setProperty('--phone-x', `${(w - PHONE_W * s) / 2}px`);
      el.style.setProperty('--phone-y', `${(h - PHONE_H * s) / 2}px`);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  return (
    // cn() doesn't merge conflicting utilities, so a caller's `absolute` replaces `relative` here
    <div ref={box} className={cn('phone-box', !/(^| )(absolute|fixed)( |$)/.test(className ?? '') && 'relative', className)}>
      <div
        role="img"
        aria-label={label}
        className="absolute top-0 left-0 origin-top-left rounded-phone bg-[#0A0F0D] p-[14px] shadow-float"
        style={{
          width: PHONE_W,
          height: PHONE_H,
          transform: 'translate3d(var(--phone-x, 0px), var(--phone-y, 0px), 0) scale(var(--phone-s, 0.8))',
        }}
      >
        {/* Hardware edge: a 2px hairline ring, not a glow */}
        <span aria-hidden className="pointer-events-none absolute inset-0 rounded-phone shadow-[0_0_0_2px_#2a312e]" />
        <div className="phone-screen relative h-full w-full overflow-hidden rounded-[48px] bg-card text-ink" aria-hidden>
          <span className="absolute top-3 left-1/2 z-30 h-[34px] w-[120px] -translate-x-1/2 rounded-[20px] bg-[#0A0F0D]" />
          {children}
          {/* Home indicator: the one consistent phone (stageshow → faults) */}
          <span className="absolute bottom-2 left-1/2 z-30 h-[5px] w-[134px] -translate-x-1/2 rounded-full bg-ink/85" />
        </div>
      </div>
    </div>
  );
}

/** iOS-like status bar: time on the left, signal and battery on the right */
export function StatusBar({ time, onDark }: { time: string; onDark?: boolean }) {
  return (
    <div className={cn('absolute inset-x-0 top-0 z-20 flex h-[54px] items-center justify-between px-[30px] pt-1 text-[16px] font-semibold', onDark ? 'text-white' : 'text-ink')}>
      <span className="nums">{time}</span>
      <svg width="62" height="12" viewBox="0 0 62 12" aria-hidden className="fill-current">
        <rect x="0" y="7" width="3" height="5" rx="1" />
        <rect x="5" y="5" width="3" height="7" rx="1" />
        <rect x="10" y="3" width="3" height="9" rx="1" />
        <rect x="15" y="1" width="3" height="11" rx="1" />
        <rect x="34" y="1" width="24" height="11" rx="3" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <rect x="36" y="3" width="17" height="7" rx="1.5" />
        <rect x="59" y="4.5" width="2" height="4" rx="1" />
      </svg>
    </div>
  );
}
