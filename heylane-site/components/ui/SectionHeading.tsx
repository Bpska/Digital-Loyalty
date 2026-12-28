import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

type SectionHeadingProps = {
  /** Small tag above the title, e.g. <Tag>Coming soon</Tag> */
  tag?: ReactNode;
  title: ReactNode;
  lead?: ReactNode;
  /** `h1` only for page heroes; sections use `h2` */
  as?: 'h1' | 'h2' | 'h3';
  align?: 'start' | 'center';
  /** Text colours for night sections */
  onNight?: boolean;
  className?: string;
  id?: string;
};

export function SectionHeading({ tag, title, lead, as: H = 'h2', align = 'start', onNight, className, id }: SectionHeadingProps) {
  return (
    <div className={cn('flex flex-col gap-5', align === 'center' && 'items-center text-center', className)}>
      {tag}
      <H
        id={id}
        className={cn(
          'font-display font-semibold',
          H === 'h1' ? 'text-hero' : H === 'h2' ? 'text-h2' : 'text-h3',
          H !== 'h3' && 'max-w-[16ch]',
          onNight ? 'text-white' : 'text-ink',
        )}
      >
        {title}
      </H>
      {lead && <p className={cn('text-lead max-w-[46ch]', onNight ? 'text-white/75' : 'text-ink-2')}>{lead}</p>}
    </div>
  );
}
