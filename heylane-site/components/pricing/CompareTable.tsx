import { Tick } from '@/components/ui/Tick';
import { compareRows as staticCompareRows, plans as staticPlans, type CompareCell, type CompareRow, type Plan, type PlanId } from '@/content/plans';
import { Multiplier } from './PlanCard';
import { cn } from '@/lib/cn';

type Labels = { title: string; included: string; notIncluded: string };

/** "1,000 (5×)" → value + multiplier tag */
function Cell({ cell, labels, pro }: { cell: CompareCell; labels: Labels; pro: boolean }) {
  if (typeof cell === 'boolean') return <Tick on={cell} label={cell ? labels.included : labels.notIncluded} />;
  const m = /^(.*) \(([^)]+×)\)$/.exec(cell);
  if (m?.[1] && m[2]) {
    return (
      <span className="whitespace-nowrap">
        <b className="font-semibold text-ink">{m[1]}</b>
        <Multiplier value={m[2]} />
      </span>
    );
  }
  return <span className={cn(pro && 'font-semibold text-ink')}>{cell}</span>;
}

/**
 * Every plan, every feature (01-PRODUCT.md table). The featured plan column is highlighted.
 * On narrow screens the table scrolls sideways with a sticky first column (07-KNOWN-ISSUES.md).
 * `order` or `featuredFirst` sets the column order (mobile shows the featured plan first, as the cards do).
 */
export function CompareTable({
  labels,
  order,
  plans = staticPlans,
  rows = staticCompareRows,
  featuredFirst = false,
  className,
}: {
  labels: Labels;
  order?: PlanId[];
  plans?: Plan[];
  rows?: CompareRow[];
  featuredFirst?: boolean;
  className?: string;
}) {
  const cols: Plan[] = order
    ? order.map((id) => plans.find((p) => p.id === id)).filter((p): p is Plan => Boolean(p))
    : featuredFirst
      ? [...plans.filter((p) => p.featured), ...plans.filter((p) => !p.featured)]
      : plans;
  return (
    // `relative`: the sr-only labels are absolutely positioned and must stay inside the scroller,
    // or they widen the page on phones
    <div className={cn('compare-wrap relative overflow-x-auto rounded-3xl bg-card ring-1 ring-line', className)} tabIndex={0} role="region" aria-label={labels.title}>
      <table className="w-full min-w-[600px] md:min-w-[760px] border-collapse text-[15px] md:text-base">
        <thead>
          <tr>
            <th scope="col" className="compare-sticky px-4 py-[18px] text-left font-sans font-semibold">
              {labels.title}
            </th>
            {cols.map((p) => (
              <th key={p.id} scope="col" className={cn('px-4 py-[18px] text-center font-sans font-semibold whitespace-nowrap', p.featured && 'bg-night text-white')}>
                {p.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.label}>
              <th scope="row" className="compare-sticky border-t border-line px-4 py-3.5 text-left font-normal text-ink-2">
                {row.label}
              </th>
              {cols.map((col) => {
                const pro = !!col.featured;
                return (
                  <td key={col.id} className={cn('border-t border-line px-4 py-3.5 text-center text-ink-2 nums', pro && 'bg-mint/45')}>
                    <Cell cell={row.cells[col.id] ?? false} labels={labels} pro={pro} />
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
