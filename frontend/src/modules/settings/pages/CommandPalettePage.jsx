import React, { useEffect } from 'react';
import { Search } from 'lucide-react';
import { KeyHint } from '@/shared/components/ui/KeyHint';

const openSearch = () => window.dispatchEvent(new CustomEvent('heylane_open_command_palette'));

// All entry points use AppShell's search panel, business-specific results and theme.
export default function CommandPalettePage() {
  useEffect(() => {
    // Wait until AppShell has registered its listener, including on direct page loads.
    const timer = window.setTimeout(openSearch, 0);
    return () => window.clearTimeout(timer);
  }, []);

  return <div className="w-full rounded-2xl border p-6 sm:p-12" style={{ backgroundColor: 'var(--cafe-section-bg, #FFFFFF)', borderColor: 'var(--cafe-border, #E4E4E7)', color: 'var(--cafe-text, #0D0D0D)' }}>
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-2xl" style={{ background: 'color-mix(in srgb, var(--cafe-accent, #111111) 8%, var(--cafe-section-bg, #FFFFFF))', color: 'var(--cafe-accent, #111111)' }}><Search aria-hidden="true" className="h-6 w-6" /></div>
      <h1 className="text-xl font-bold">Search your business panel</h1>
      <p className="text-sm leading-6" style={{ color: 'var(--cafe-muted-text, #52525B)' }}>Find your screens, bookings, customers and records, or open a quick action.</p>
      <button type="button" onClick={openSearch} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold" style={{ backgroundColor: 'var(--cafe-accent, #111111)', color: 'var(--cafe-accent-text, #FFFFFF)' }}><Search aria-hidden="true" className="h-4 w-4" />Open search</button>
      <span className="inline-flex items-center gap-2 text-xs" style={{ color: 'var(--cafe-muted-text, #52525B)' }}>Keyboard shortcut<KeyHint shortcut="Ctrl+K" /></span>
    </div>
  </div>;
}
