import { cn } from '@/lib/cn';

export type AvatarTone = 'emerald' | 'gold' | 'ink';

const tones: Record<AvatarTone, string> = {
  emerald: 'bg-emerald text-white',
  gold: 'bg-gold-deep text-white',
  ink: 'bg-ink text-white',
};

/** Initials avatar for sample people. Never a photo of a real person. */
export function Avatar({ initials, tone = 'emerald', className }: { initials: string; tone?: AvatarTone; className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('inline-grid shrink-0 place-items-center rounded-full font-sans font-semibold tracking-wide', tones[tone], className)}
    >
      {initials}
    </span>
  );
}

/** Overlapping row of avatars */
export function AvatarStack({
  people,
  size = 'size-8 text-xs',
  ring = 'ring-white',
  overlap = '-ml-2.5',
  className,
  itemClassName,
}: {
  people: readonly { initials: string; tone: AvatarTone }[];
  size?: string;
  ring?: string;
  /** Negative margin between avatars */
  overlap?: string;
  className?: string;
  itemClassName?: string;
}) {
  return (
    <span className={cn('flex', className)} aria-hidden>
      {people.map((p, i) => (
        <Avatar key={p.initials} initials={p.initials} tone={p.tone} className={cn(size, 'ring-[3px]', ring, i > 0 && overlap, itemClassName)} />
      ))}
    </span>
  );
}
