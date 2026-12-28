import { Button } from '@/components/ui/Button';
import type { ButtonLink } from '@/content/pages/types';
import { siteHref, type Audience } from '@/lib/site';

/** A page's buttons: each link resolves to its own site (`audience` on the link, else the page's) */
export function ButtonRow({ links, audience, onNight, className }: { links: ButtonLink[]; audience: Audience; onNight?: boolean; className?: string }) {
  return (
    <div className={className ?? 'flex flex-wrap gap-3'}>
      {links.map((l, i) => (
        <Button key={l.label} href={siteHref(l.audience ?? audience, l.href)} variant={l.variant ?? (i === 0 ? (onNight ? 'gold' : 'emerald') : 'outline')}>
          {l.label}
        </Button>
      ))}
    </div>
  );
}

/** Heading classes for inner pages: one step below the homepage h2 (docs/09 → Type) */
export const pageH1 = 'font-display text-[clamp(38px,4.6vw,68px)] leading-[1.02] font-semibold tracking-[-0.025em] max-w-[18ch]';
export const pageH2 = 'font-display text-[clamp(30px,3.4vw,52px)] leading-[1.05] font-semibold tracking-[-0.02em] max-w-[20ch]';
