import { Button } from '@/components/ui/Button';
import { Tag } from '@/components/ui/Tag';
import { proBadge, proDelta, type Plan } from '@/content/plans';
import { cn } from '@/lib/cn';

/** Gold multiplier tag (5×, 4×, 3×), bound to the last word with a no-break space */
export function Multiplier({ value, className }: { value: string; className?: string }) {
  return (
    <>
      {' '}
      <em className={cn('ml-0.5 inline-block rounded-pill bg-gold px-[7px] py-0.5 align-[1px] text-[12px] leading-[1.35] font-bold not-italic text-ink nums', className)}>
        {value}
      </em>
    </>
  );
}

/**
 * One plan (01-PRODUCT.md → Plans and pricing). The featured plan (Lane Pro) is the dominant
 * card: night, raised, "Best value", "Only ₹1,101 more than Growth" and the multiplier tags.
 * No "most popular", no strikethrough prices.
 */
export function PlanCard({ plan, href, perYear, className }: { plan: Plan; href: string; perYear: string; className?: string }) {
  const pro = !!plan.featured;
  const badgeText = plan.badge !== undefined ? plan.badge : pro ? proBadge : '';
  const deltaText = plan.delta !== undefined ? plan.delta : pro ? proDelta : null;
  return (
    <article
      aria-labelledby={`plan-${plan.id}`}
      className={cn(
        'plan-card relative flex flex-col rounded-[28px] px-6 pt-8 pb-6 md:px-[26px]',
        pro ? 'bg-night pt-10 text-white shadow-float' : 'bg-paper text-ink',
        className,
      )}
    >
      {badgeText && (
        <span data-best className="absolute -top-3.5 left-[26px]">
          <Tag tone="gold" className="px-3 py-2 text-[13px] font-semibold">
            {badgeText}
          </Tag>
        </span>
      )}
      <h3 id={`plan-${plan.id}`} className="font-display text-[26px] leading-tight font-semibold tracking-[-0.02em]">
        {plan.name}
      </h3>
      <p className={cn('mt-2 text-base lg:min-h-[52px]', pro ? 'text-white/72' : 'text-ink-2')}>{plan.positioning}</p>
      <p className="mt-6 font-display text-[36px] leading-none font-semibold tracking-[-0.03em] nums">
        {plan.price}
        {plan.priceValue !== null && <small className={cn('ml-1.5 font-sans text-[15px] font-medium tracking-normal', pro ? 'text-white/70' : 'text-ink-3')}>{perYear}</small>}
      </p>
      <p className={cn('mt-2.5 text-[14px] nums', pro ? 'text-white/70' : 'text-ink-3')}>
        {plan.perDay}
        {deltaText && <b className="mt-0.5 block font-semibold text-gold">{deltaText}</b>}
      </p>
      <p className={cn('mt-6 mb-3 min-h-[20px] text-[14px] font-semibold', pro ? 'text-white/80' : 'text-ink-2')}>{plan.includes ?? ''}</p>
      <ul className="mb-8 grid gap-3 text-base leading-snug">
        {plan.items.map((item) => (
          <li key={item.text} className="grid grid-cols-[18px_1fr] gap-2">
            <i aria-hidden className={cn('mt-[8px] block size-2 rounded-full', pro ? 'bg-gold' : 'bg-emerald')} />
            <span>
              {item.text}
              {item.multiplier && <Multiplier value={item.multiplier} />}
            </span>
          </li>
        ))}
      </ul>
      <Button href={href} variant={pro ? 'gold' : 'ink'} className="mt-auto w-full" aria-describedby={`plan-${plan.id}`}>
        {plan.cta}
      </Button>
    </article>
  );
}
