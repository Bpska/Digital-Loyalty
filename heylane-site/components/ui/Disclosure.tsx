'use client';

import { useId, useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { Icon } from './Icon';
import { cn } from '@/lib/cn';

/**
 * A disclosure with an animated height (motion scale: 300ms, power2.out; the content moves 12px,
 * it never pops). Closed by default at every width (phase 2.7: the four plan cards carry the
 * decision and the table is for people who want detail). Height animates through
 * `grid-template-rows` (0fr ↔ 1fr), so the content keeps its natural height. Closed content is
 * `inert`. Reduced motion: the global rule makes the change instant.
 */
export function Disclosure({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);

  return (
    <div className={className}>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen(!open)}
        className="hl-press inline-flex min-h-11 items-center gap-2.5 rounded-pill px-5 font-semibold text-ink shadow-[inset_0_0_0_1.5px_var(--color-ink)] hover:bg-ink hover:text-white"
      >
        {label}
        <Icon icon={ChevronDown} size={18} className={cn('transition-transform duration-[var(--dur-tab)] ease-[var(--ease-power2-out)]', open && 'rotate-180')} />
      </button>
      <div id={id} className={cn('grid transition-[grid-template-rows] duration-[var(--dur-tab)] ease-[var(--ease-power2-out)]', open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]')}>
        <div className="min-h-0 overflow-hidden" inert={!open || undefined}>
          <div
            className={cn(
              'pt-6 transition-[opacity,translate] duration-[var(--dur-tab)] ease-[var(--ease-power2-out)]',
              open ? 'translate-y-0 opacity-100' : '-translate-y-3 opacity-0',
            )}
          >
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}
