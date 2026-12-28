import { mapCredit } from '@/content/maps';
import { cn } from '@/lib/cn';

/** Required OSM attribution, in small text under every map visual (06-ASSET-PROMPTS.md) */
export function MapCredit({ onNight, className }: { onNight?: boolean; className?: string }) {
  return <p className={cn('text-xs leading-snug', onNight ? 'text-white/55' : 'text-ink-3', className)}>{mapCredit}</p>;
}
