import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { hosts, rootAudience, type Audience } from '@/lib/site';

// /og.png: built at build time (a static route handler, so the export has a real .png file), one per site (the build's root audience). Brand tokens and the approved
// reverse logo only: no photos. Fonts are static TTF instances of the site fonts in assets/og/
// (satori reads TTF, not the WOFF2 the site ships).
export const dynamic = 'force-static';
export const size = { width: 1200, height: 630 };

const copy: Record<Audience, { logo: string; ratio: number; head: string; sub: string; host: string }> = {
  customer: {
    logo: 'HeyLane-Horizontal-Reverse.svg',
    ratio: 1643.5735 / 344.155,
    head: 'Your neighbourhood. All connected.',
    sub: 'Discover local businesses, earn eligible rewards and enjoy membership benefits. Launching in Bhubaneswar, Odisha.',
    host: hosts.customer,
  },
  business: {
    logo: 'HeyLane-Business-Reverse.svg',
    ratio: 1765.0735 / 482.6259,
    head: 'Run your business. Build the next visit.',
    sub: 'Billing, inventory, industry tools, Lane Maps and customer loyalty for local businesses in Bhubaneswar, Odisha.',
    host: hosts.business,
  },
};

export async function GET() {
  const c = copy[rootAudience];
  const root = process.cwd();
  const [svg, display, body] = await Promise.all([
    readFile(join(root, 'brand/svg', c.logo)),
    readFile(join(root, 'assets/og/Bricolage-SemiBold.ttf')),
    readFile(join(root, 'assets/og/Geist-Medium.ttf')),
  ]);
  const logoH = rootAudience === 'business' ? 96 : 72;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0B3328', color: '#F4F3EE', padding: '72px 80px' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`data:image/svg+xml;base64,${svg.toString('base64')}`} width={Math.round(logoH * c.ratio)} height={logoH} alt="" />
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ fontFamily: 'Bricolage', fontSize: 84, lineHeight: 1.04, letterSpacing: -2, maxWidth: 980 }}>{c.head}</div>
          <div style={{ fontFamily: 'Geist', fontSize: 30, lineHeight: 1.4, marginTop: 28, maxWidth: 900, color: '#DDEDE4' }}>{c.sub}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ width: 96, height: 8, background: '#F5B321', borderRadius: 4 }} />
          <div style={{ fontFamily: 'Geist', fontSize: 26, color: '#DDEDE4' }}>{c.host}</div>
        </div>
      </div>
    ),
    {
      ...size,
      fonts: [
        { name: 'Bricolage', data: display, weight: 600, style: 'normal' },
        { name: 'Geist', data: body, weight: 500, style: 'normal' },
      ],
    },
  );
}
