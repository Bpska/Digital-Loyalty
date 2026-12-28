import type { CSSProperties, ReactNode } from 'react';
import { cn } from '@/lib/cn';

/*
 * Small parts for product demos (stageshow → Parts). All are drawn at design size inside a
 * <Stage>; they never scale their own type. Grays come from HeyLane tokens (03-DESIGN.md).
 * Honesty labels ("Illustrative", "Sample") sit inside the frame, as a Tag in the chrome
 * (docs/08 → owner decisions), never as a caption under the visual.
 */

/** App window with real chrome: three neutral lights, the app name, and a slot on the right */
export function Window({
  title,
  aside,
  children,
  className,
  bodyClassName,
}: {
  title: ReactNode;
  /** Right side of the title bar: usually the honesty Tag */
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <div className={cn('flex flex-col overflow-hidden rounded-[20px] bg-card text-ink shadow-float ring-1 ring-ink/8', className)}>
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-line bg-[#FAFAF7] px-4">
        <i className="block size-3 rounded-full bg-[#E1E4DF]" />
        <i className="block size-3 rounded-full bg-[#E1E4DF]" />
        <i className="block size-3 rounded-full bg-[#E1E4DF]" />
        <span className="ml-3 text-[13px] font-semibold text-ink-2">{title}</span>
        {aside && <span className="ml-auto flex items-center gap-2">{aside}</span>}
      </div>
      <div className={cn('relative min-h-0 flex-1', bodyClassName)}>{children}</div>
    </div>
  );
}

/** Placeholder line for text the story doesn't need. Keep them at the edges, never where the eye lands. */
export function Bar({ w = '60%', className, dark }: { w?: string | number; className?: string; dark?: boolean }) {
  return <i aria-hidden className={cn('block h-2.5 rounded-full', dark ? 'bg-white/12' : 'bg-[#E8EBE6]', className)} style={{ width: w }} />;
}

/** A list row: avatar or icon, a title with an optional line under it, and a trailing slot */
export function Row({
  lead,
  title,
  sub,
  trail,
  className,
  ...rest
}: {
  lead?: ReactNode;
  title: ReactNode;
  sub?: ReactNode;
  trail?: ReactNode;
  className?: string;
} & Record<`data-${string}`, string | number | boolean | undefined>) {
  return (
    <div className={cn('grid grid-cols-[auto_1fr_auto] items-center gap-3', className)} {...rest}>
      {lead ?? <span />}
      <span className="min-w-0">
        <b className="block truncate text-[15px] leading-tight font-semibold">{title}</b>
        {sub && <small className="mt-0.5 block truncate text-[13px] leading-tight text-ink-3">{sub}</small>}
      </span>
      {trail ?? <span />}
    </div>
  );
}

/**
 * A number that rolls (stageshow → Count). Fixed tabular width so neighbours never shift.
 * Tween it with `count()` from choreo.ts; the rendered value is the resting (poster) value.
 */
export function Count({
  value,
  prefix = '',
  suffix = '',
  minCh,
  className,
  ...rest
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  /** Reserved width in ch for the whole figure, sign included */
  minCh?: number;
  className?: string;
} & Record<`data-${string}`, string | number | boolean | undefined>) {
  return (
    <span className={cn('inline-block text-right whitespace-nowrap nums', className)} style={minCh ? ({ minWidth: `${minCh}ch` } as CSSProperties) : undefined} {...rest}>
      {prefix}
      <span data-count-value>{value.toLocaleString('en-IN')}</span>
      {suffix}
    </span>
  );
}

/** A small pill inside app UI */
export function Chip({ children, tone = 'mint', className }: { children: ReactNode; tone?: 'mint' | 'night' | 'gold' | 'line' | 'ink'; className?: string }) {
  const tones = {
    mint: 'bg-mint text-emerald-deep',
    night: 'bg-night text-white',
    gold: 'bg-gold text-ink',
    line: 'text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]',
    ink: 'bg-ink text-white',
  };
  return <span className={cn('inline-flex items-center gap-1 rounded-pill px-2.5 py-1 text-[12px] leading-none font-semibold whitespace-nowrap', tones[tone], className)}>{children}</span>;
}

/** A floating notice (stageshow → Toast): enters from its edge, holds, and leaves with a cause */
export function Toast({ lead, title, sub, trail, className, ...rest }: { lead?: ReactNode; title: ReactNode; sub?: ReactNode; trail?: ReactNode; className?: string } & Record<`data-${string}`, string | number | boolean | undefined>) {
  return (
    <div
      className={cn('flex items-center gap-3 rounded-[18px] bg-card py-3 pr-4 pl-3 text-ink shadow-[0_1px_2px_rgb(13_23_20/0.08),0_14px_36px_-8px_rgb(13_23_20/0.28)] ring-1 ring-ink/6', className)}
      {...rest}
    >
      {lead}
      <span className="min-w-0">
        <b className="block text-[15px] leading-tight font-semibold whitespace-nowrap">{title}</b>
        {sub && <small className="mt-0.5 block text-[13px] leading-tight whitespace-nowrap text-ink-2">{sub}</small>}
      </span>
      {trail && <span className="ml-auto pl-2">{trail}</span>}
    </div>
  );
}

/** A conversation (stageshow → Thread with Bubble) */
export function Thread({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-2', className)}>{children}</div>;
}

export function Bubble({
  from,
  children,
  className,
  ...rest
}: { from: 'them' | 'me'; children: ReactNode; className?: string } & Record<`data-${string}`, string | number | boolean | undefined>) {
  return (
    <div
      className={cn(
        'max-w-[80%] rounded-[20px] px-3.5 py-2.5 text-[15px] leading-snug',
        from === 'them' ? 'self-start rounded-bl-[6px] bg-[#EFF1EC] text-ink' : 'self-end rounded-br-[6px] bg-emerald text-white',
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

/** The animated mouse pointer. Its hotspot is the top-left corner; move it with choreo.ts. */
export function Cursor({ className }: { className?: string }) {
  return (
    <span data-cursor className={cn('pointer-events-none absolute top-0 left-0 z-40 block', className)} style={{ transform: 'translate(-60px, -60px)' }}>
      <i data-cursor-ring className="absolute -top-3.5 -left-3.5 block size-7 rounded-full border-2 border-ink/35 opacity-0" />
      <svg data-cursor-glyph width="22" height="26" viewBox="0 0 22 26" className="relative block drop-shadow-[0_2px_3px_rgb(13_23_20/0.25)]">
        <path d="M2 1.5v19.2l4.9-4.5 3.1 7.3 3.5-1.5-3.1-7.1 6.8-.4L2 1.5Z" fill="#0D1714" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** A finger tap on a phone: a soft disc centred on its point. Move it with choreo.ts. */
export function Touch({ className }: { className?: string }) {
  return (
    <span data-touch className={cn('pointer-events-none absolute top-0 left-0 z-40 block opacity-0', className)}>
      <i data-touch-ring className="absolute -top-7 -left-7 block size-14 rounded-full border-2 border-white/90 opacity-0" />
      <i data-touch-dot className="absolute -top-[22px] -left-[22px] block size-11 rounded-full bg-ink/22 shadow-[inset_0_0_0_2px_rgb(255_255_255/0.85)]" />
    </span>
  );
}
