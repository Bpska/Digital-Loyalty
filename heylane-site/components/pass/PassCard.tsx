import type { ReactNode } from 'react';
import { EnamelTexture } from '@/components/art/EnamelTexture';
import { Logo } from '@/components/brand/Logo';
import { cn } from '@/lib/cn';

export type PassVariant = 'cafe' | 'salon' | 'stay';

const variants: Record<PassVariant, { card: string; sub: string; dark: boolean }> = {
  cafe: { card: 'bg-emerald text-white', sub: 'text-white/75', dark: true },
  salon: { card: 'bg-ink text-white', sub: 'text-white/70', dark: true },
  stay: { card: 'bg-mint text-ink', sub: 'text-ink-2', dark: false },
};

type PassCardProps = {
  variant: PassVariant;
  name: string;
  kind: string;
  benefit: ReactNode;
  /** Bottom row, e.g. "Sample" and "1,000 pts" */
  footer?: ReactNode;
  className?: string;
  /** Extra layers (active overlay, stamp) */
  children?: ReactNode;
};

/**
 * A member pass as an enamelled object (03-DESIGN.md → Visual quality bar): a flat enamel colour
 * with fired grain and the lane ribbon printed at 4% (EnamelTexture), and an embossed HeyLane
 * symbol. No moving sheen. The texture sits above `children` (e.g. the night "active" layer) and
 * below the content; a stamp needs `z-10`.
 */
export function PassCard({ variant, name, kind, benefit, footer, className, children }: PassCardProps) {
  const v = variants[variant];
  return (
    <div className={cn('pass-material relative flex flex-col justify-between overflow-hidden', v.card, v.dark ? 'is-dark' : 'is-light', className)}>
      {children}
      <EnamelTexture tone={v.dark ? 'dark' : 'light'} />
      <div className="relative flex items-start justify-between gap-4">
        <div className="min-w-0">
          <p className="pass-name font-display font-semibold tracking-[-0.02em]">{name}</p>
          <p className={cn('pass-kind', v.sub)}>{kind}</p>
        </div>
        <span className="pass-emboss shrink-0">
          <Logo variant={v.dark ? 'symbol-reverse' : 'symbol'} height={30} label={null} />
        </span>
      </div>
      <div className="relative">
        <p className="pass-benefit font-display font-semibold tracking-[-0.01em]">{benefit}</p>
        {footer && <div className={cn('pass-footer mt-3 flex items-end justify-between gap-3 nums', v.sub)}>{footer}</div>}
      </div>
    </div>
  );
}
