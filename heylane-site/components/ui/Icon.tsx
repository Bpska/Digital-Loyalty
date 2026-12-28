import type { LucideIcon, LucideProps } from 'lucide-react';

type IconProps = Omit<LucideProps, 'size' | 'strokeWidth'> & {
  icon: LucideIcon;
  /** 18 or 20 px only (03-DESIGN.md → Visual quality bar) */
  size?: 18 | 20;
  /** Accessible name. Omit for decorative icons next to text. */
  label?: string;
};

/** The one icon set: lucide-react at 1.5 stroke. Import icons by name, e.g. `import { MapPin } from 'lucide-react'`. */
export function Icon({ icon: Glyph, size = 20, label, ...rest }: IconProps) {
  return (
    <Glyph
      size={size}
      strokeWidth={1.5}
      absoluteStrokeWidth
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
      focusable="false"
      {...rest}
    />
  );
}
