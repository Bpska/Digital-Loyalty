import { Check, Minus } from 'lucide-react';
import { Icon } from './Icon';
import { cn } from '@/lib/cn';

/**
 * Included / not included marks for comparison tables. The mark is decorative; the accessible
 * name comes from `label` (screen-reader only).
 */
export function Tick({ on, label, className }: { on: boolean; label: string; className?: string }) {
  return (
    <span className={cn('inline-flex items-center justify-center', className)}>
      {on ? (
        <span aria-hidden className="grid size-7 place-items-center rounded-full bg-mint text-emerald">
          <Icon icon={Check} size={18} />
        </span>
      ) : (
        <span aria-hidden className="grid size-7 place-items-center text-ink-3">
          <Icon icon={Minus} size={18} />
        </span>
      )}
      <span className="sr-only">{label}</span>
    </span>
  );
}
