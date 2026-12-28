import type { MetadataRoute } from 'next';
import { rootAudience } from '@/lib/site';

export const dynamic = 'force-static';

const site = {
  customer: { name: 'HeyLane', short: 'HeyLane', description: 'Discover local businesses, earn eligible rewards and enjoy membership benefits. Launching in Bhubaneswar, Odisha.', theme: '#007F5F' },
  business: { name: 'HeyLane Business', short: 'HeyLane Biz', description: 'Billing, inventory, industry tools, Lane Maps and customer loyalty for local businesses in Bhubaneswar, Odisha.', theme: '#0B3328' },
} as const;

/** Web manifest, one per site (the build's root audience). Icons come from scripts/make-icons.mjs. */
export default function manifest(): MetadataRoute.Manifest {
  const s = site[rootAudience];
  const dir = `/icons/${rootAudience}`;
  return {
    name: s.name,
    short_name: s.short,
    description: s.description,
    start_url: '/',
    scope: '/',
    display: 'browser',
    lang: 'en-IN',
    background_color: '#0B3328',
    theme_color: s.theme,
    icons: [
      { src: `${dir}/icon-192.png`, sizes: '192x192', type: 'image/png' },
      { src: `${dir}/icon-512.png`, sizes: '512x512', type: 'image/png' },
      { src: `${dir}/icon-maskable-512.png`, sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
