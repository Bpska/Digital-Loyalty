import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { bricolage, geist } from './fonts';
import { MotionProvider } from '@/components/motion/MotionProvider';
import { GlobalCanvas } from '@/components/three/GlobalCanvas';
import { AudienceSwitch } from '@/components/layout/AudienceSwitch';
import { robotsFor } from '@/lib/seo';
import { isPreview, rootAudience, siteUrl } from '@/lib/site';
import './globals.css';
// After globals: home-page component styles (native @layer components, declared by Tailwind first)
import './styles/home.css';
import './styles/business.css';
import './styles/demos.css';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  // Every page sets its own title, description and canonical (lib/seo.ts); these cover the 404 page.
  title: rootAudience === 'business' ? 'HeyLane Business' : 'HeyLane',
  robots: robotsFor(),
  // Per-site favicons and app icons: public/icons/<site>/ (scripts/make-icons.mjs)
  icons: {
    icon: [
      { url: `/icons/${rootAudience}/icon.svg`, type: 'image/svg+xml' },
      { url: `/icons/${rootAudience}/favicon-32.png`, sizes: '32x32', type: 'image/png' },
      { url: `/icons/${rootAudience}/favicon.ico`, sizes: 'any' },
    ],
    apple: { url: `/icons/${rootAudience}/apple-touch-icon.png`, sizes: '180x180' },
  },
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#0B3328',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-IN" className={`${bricolage.variable} ${geist.variable}`}>
      <body>
        <MotionProvider>
          {children}
          <GlobalCanvas />
          {isPreview && <AudienceSwitch />}
        </MotionProvider>
      </body>
    </html>
  );
}
