import Link from '@/components/ui/Link';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'gold' | 'emerald' | 'ink' | 'outline';
export type ButtonSize = 'md' | 'sm';

const base =
  'inline-flex items-center justify-center gap-2.5 rounded-pill font-sans font-semibold whitespace-nowrap select-none ' +
  'hl-press ' +
  'disabled:pointer-events-none disabled:opacity-50';

const sizes: Record<ButtonSize, string> = {
  // 56px and 46px: both above the 44px touch-target minimum
  md: 'min-h-14 px-7 text-base',
  sm: 'min-h-[46px] px-[22px] text-[15px]',
};

const variants: Record<ButtonVariant, string> = {
  // Gold is the primary CTA on dark, and rare: one per view (03-DESIGN.md)
  gold: 'bg-gold text-ink hover:bg-[#ffc53d]',
  emerald: 'bg-emerald text-white hover:bg-emerald-deep',
  ink: 'bg-ink text-white hover:bg-[#24302b]',
  outline: 'bg-transparent text-current shadow-[inset_0_0_0_1.5px_currentColor] hover:bg-current/8',
};

export function buttonClass(variant: ButtonVariant = 'emerald', size: ButtonSize = 'md', className?: string) {
  return cn(base, sizes[size], variants[variant], className);
}

type CommonProps = { variant?: ButtonVariant; size?: ButtonSize; className?: string; children: ReactNode };

type ButtonAsLink = CommonProps & { href: string } & Omit<ComponentPropsWithoutRef<'a'>, 'href' | 'className'>;
type ButtonAsButton = CommonProps & { href?: undefined } & Omit<ComponentPropsWithoutRef<'button'>, 'className'>;

export function Button(props: ButtonAsLink | ButtonAsButton) {
  if (props.href !== undefined) {
    const { variant, size, className, children, href, ...rest } = props;
    const external = /^https?:\/\//.test(href);
    if (external) {
      return (
        <a href={href} className={buttonClass(variant, size, className)} {...rest}>
          {children}
        </a>
      );
    }
    return (
      <Link href={href} className={buttonClass(variant, size, className)} {...rest}>
        {children}
      </Link>
    );
  }
  const { variant, size, className, children, type = 'button', ...rest } = props;
  return (
    <button type={type} className={buttonClass(variant, size, className)} {...rest}>
      {children}
    </button>
  );
}
