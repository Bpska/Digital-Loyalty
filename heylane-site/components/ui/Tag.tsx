import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type TagTone = 'mint' | 'night' | 'gold' | 'line';

const tones: Record<TagTone, string> = {
  mint: 'bg-mint text-emerald-deep',
  night: 'bg-white/10 text-white/85',
  gold: 'bg-gold text-ink',
  line: 'bg-transparent text-ink-2 shadow-[inset_0_0_0_1px_var(--color-line)]',
};

/** Small sentence-case label: "Coming soon", "Sample", "Illustrative data", "Best value". */
export function Tag({ tone = 'mint', className, children }: { tone?: TagTone; className?: string; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill px-2.5 py-1.5 font-sans text-xs leading-none font-medium whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
