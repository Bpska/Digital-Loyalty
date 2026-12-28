import { Avatar } from '@/components/ui/Avatar';
import { Tag } from '@/components/ui/Tag';
import { businessHome } from '@/content/copy/business-home';
import { cn } from '@/lib/cn';

const { industryCards } = businessHome;
type Slug = keyof typeof industryCards.bySlug;

/**
 * One product UI fragment per industry (a café counter order, a stay reservation, a grocery
 * preorder …), laid over the industry photo. A still: the tab change is its only motion.
 * Sample data, labelled inside the card.
 */
export function IndustryCard({ slug, className }: { slug: string; className?: string }) {
  const card = industryCards.bySlug[slug as Slug];
  if (!card) return null;
  return (
    <div aria-hidden className={cn('w-full rounded-[22px] bg-card p-4 text-ink shadow-float ring-1 ring-ink/6 md:p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        <b className="font-display text-[19px] leading-tight font-semibold tracking-[-0.015em] md:text-[21px]">{card.title}</b>
        <Tag tone="line">{industryCards.tag}</Tag>
      </div>
      <ul className="mt-3">
        {card.lines.map(([k, v]) => (
          <li key={k} className="flex items-baseline justify-between gap-4 border-t border-line py-2.5 text-[16px]">
            <span className="min-w-0 truncate">{k}</span>
            <span className={cn('shrink-0 nums', /Low|New/.test(v) ? 'font-semibold text-ink' : 'text-ink-2')}>{v}</span>
          </li>
        ))}
      </ul>
      {card.total && (
        <div className="flex items-baseline justify-between border-t border-line pt-3">
          <span className="text-[14px] text-ink-3">{card.total[0]}</span>
          <b className="font-display text-[26px] leading-none font-semibold tracking-[-0.02em] nums">{card.total[1]}</b>
        </div>
      )}
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-paper p-2.5">
        <Avatar initials={card.who.initials} tone="emerald" className="size-10 text-[13px]" />
        <span className="min-w-0">
          <b className="block text-[15px] leading-tight font-semibold">{card.who.name}</b>
          <small className="block truncate text-[14px] leading-tight text-emerald-deep">{card.who.note}</small>
        </span>
      </div>
    </div>
  );
}
