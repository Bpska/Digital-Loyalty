import localFont from 'next/font/local';

/** Bricolage Grotesque, variable (wght + opsz). Display only. */
export const bricolage = localFont({
  src: '../public/fonts/bricolage-grotesque-latin-standard-normal.woff2',
  variable: '--font-bricolage',
  weight: '200 800',
  display: 'swap',
  preload: true,
});

/** Geist Sans 400/500/600. Body and UI. */
export const geist = localFont({
  src: [
    { path: '../public/fonts/geist-sans-latin-400-normal.woff2', weight: '400', style: 'normal' },
    { path: '../public/fonts/geist-sans-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: '../public/fonts/geist-sans-latin-600-normal.woff2', weight: '600', style: 'normal' },
  ],
  variable: '--font-geist',
  display: 'swap',
  preload: true,
});
