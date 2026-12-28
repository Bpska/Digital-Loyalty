'use client';

import Link from '@/components/ui/Link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';

/**
 * Review tool for preview builds only (NEXT_PUBLIC_SITE_AUDIENCE=preview).
 * The real sites live on separate domains and never show this (07-KNOWN-ISSUES.md).
 */
export function AudienceSwitch() {
  const path = usePathname();
  const onBusiness = path.startsWith('/business');
  const onKit = path.startsWith('/dev');
  const item = 'inline-flex min-h-11 items-center rounded-pill px-4 text-sm font-medium';
  return (
    <nav
      aria-label="Preview"
      className="fixed bottom-4 left-4 z-60 flex items-center gap-1 rounded-pill bg-ink/92 p-1 text-white shadow-float"
    >
      <span className="px-3 text-xs text-white/60">Preview</span>
      <Link href="/" className={cn(item, !onBusiness && !onKit ? 'bg-white text-ink' : 'hover:bg-white/10')}>
        People
      </Link>
      <Link href="/business/" className={cn(item, onBusiness ? 'bg-white text-ink' : 'hover:bg-white/10')}>
        Businesses
      </Link>
      <Link href="/dev/kit/" className={cn(item, onKit ? 'bg-white text-ink' : 'hover:bg-white/10')}>
        Kit
      </Link>
    </nav>
  );
}
