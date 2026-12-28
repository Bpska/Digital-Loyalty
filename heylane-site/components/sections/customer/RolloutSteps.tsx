import { cn } from '@/lib/cn';

/**
 * Rollout: Bhubaneswar now → across Odisha within one year → other Indian states next.
 * The first step is live (solid emerald rule); later ones are planned (dashed). No dates.
 * Motion hooks (`data-roll-*`) are driven by the section (Local.tsx); without them this is the final state.
 */
export function RolloutSteps({ steps, className }: { steps: readonly { when: string; where: string }[]; className?: string }) {
  return (
    <ol className={cn('grid gap-8 sm:grid-cols-3 sm:gap-5', className)}>
      {steps.map((s, i) => (
        <li key={s.where} data-roll-step className="relative pt-6">
          <span
            aria-hidden
            data-roll-rule
            className={cn(
              'absolute inset-x-0 top-0',
              i === 0 ? 'h-[3px] rounded-full bg-emerald' : 'h-0 border-t-[3px] border-dashed border-line',
            )}
          />
          {i === 0 && (
            <span aria-hidden data-roll-dot className="absolute top-[-5px] left-0 size-[13px] rounded-full border-[3px] border-paper bg-emerald" />
          )}
          <span data-roll-text className="block">
            <span className={cn('block text-label', i === 0 ? 'font-semibold text-emerald-deep' : 'text-ink-3')}>{s.when}</span>
            <strong className="mt-2 block font-display text-h3 font-semibold">{s.where}</strong>
          </span>
        </li>
      ))}
    </ol>
  );
}
