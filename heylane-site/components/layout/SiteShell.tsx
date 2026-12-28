import type { ReactNode } from 'react';
import { Header } from './Header';
import { Footer } from './Footer';
import type { Audience } from '@/lib/site';

/** Header + main + footer for one audience. `initialTheme` should match the first section. */
export function SiteShell({
  audience,
  initialTheme = 'paper',
  children,
}: {
  audience: Audience;
  initialTheme?: 'night' | 'paper';
  children: ReactNode;
}) {
  return (
    <>
      <Header audience={audience} initialTheme={initialTheme} />
      <main id="main" tabIndex={-1} className="outline-none">
        {children}
      </main>
      <Footer audience={audience} />
    </>
  );
}
