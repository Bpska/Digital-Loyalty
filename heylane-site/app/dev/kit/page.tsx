import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Logo, logoSize, type LogoVariant } from '@/components/brand/Logo';
import { logoArt } from '@/components/brand/logo-art';
import { SiteShell } from '@/components/layout/SiteShell';
import { Button, type ButtonVariant } from '@/components/ui/Button';
import { SectionHeading } from '@/components/ui/SectionHeading';
import { Tag } from '@/components/ui/Tag';
import { categories } from '@/content/categories';
import { plans } from '@/content/plans';
import { AnchorDemo } from './AnchorDemo';
import { DemoKit } from './DemoKit';

export const metadata: Metadata = { title: 'Kit | HeyLane dev', robots: { index: false, follow: false } };

const colours = [
  ['night', '#0B3328', 'Dark sections, the Pro card'],
  ['night-2', '#0F3E31', 'Raised surfaces on night'],
  ['emerald', '#007F5F', 'Logo green, primary buttons on light, ticks'],
  ['emerald-deep', '#00684E', 'Hover, emerald text on paper'],
  ['mint', '#DDEDE4', 'Tags and soft fills'],
  ['paper', '#F4F3EE', 'Default page background'],
  ['card', '#FFFFFF', 'Cards and app screens'],
  ['ink', '#0D1714', 'Primary text'],
  ['ink-2', '#4A5651', 'Secondary text'],
  ['ink-3', '#5E6964', 'Muted text and captions'],
  ['line', '#DEE2DC', 'Hairlines'],
  ['gold', '#F5B321', 'The accent: pin, CTA on dark, Best value'],
  ['gold-deep', '#8F6200', 'Gold text on light'],
  ['sos', '#B53832', 'SOS only'],
] as const;

const type = [
  ['text-hero', 'Hero h1', 'Your city remembers you'],
  ['text-h2', 'Section h2', 'Seven kinds of places. One app'],
  ['text-statement', 'Statement', 'It’s time your city knew yours'],
  ['text-h3', 'h3', 'Ask your people, then chat'],
  ['text-lead', 'Lead', 'Every place runs its own programme. Your points stay there.'],
  ['text-body', 'Body', 'Lane Maps shows every participating café, salon, stay, pharmacy and shop around you.'],
  ['text-label', 'Label', 'Sample programme · ₹12,000 · 1,000 pts'],
] as const;

const logoRows: Array<{ variant: LogoVariant; size: { height?: number; capHeight?: number }; night?: boolean; use: string }> = [
  { variant: 'wordmark', size: { capHeight: 32 }, use: 'Customer header, desktop (32px cap height)' },
  { variant: 'wordmark-reverse', size: { capHeight: 32 }, night: true, use: 'Customer header on night' },
  { variant: 'horizontal', size: { capHeight: 26 }, use: 'Customer mobile header (26px cap height)' },
  { variant: 'horizontal-reverse', size: { capHeight: 26 }, night: true, use: 'Mobile header on night' },
  { variant: 'business', size: { height: 44 }, use: 'Business header, desktop (44px total height)' },
  { variant: 'business-reverse', size: { height: 44 }, night: true, use: 'Business header on night' },
  { variant: 'business', size: { height: 36 }, use: 'Business mobile header (36px total height)' },
  { variant: 'symbol', size: { height: 80 }, use: 'Full symbol (80px and above)' },
  { variant: 'symbol-reverse', size: { height: 80 }, night: true, use: 'Full symbol on night' },
  { variant: 'symbol-small', size: { height: 32 }, use: 'Responsive symbol, no pin (16–79px)' },
  { variant: 'wordmark-mono', size: { capHeight: 32 }, use: 'Single-colour use' },
];

const buttons: ButtonVariant[] = ['gold', 'emerald', 'ink', 'outline'];

function Block({ title, children, id }: { title: string; children: ReactNode; id: string }) {
  return (
    <section id={id} className="border-t border-line py-16">
      <div className="container-hl">
        <h2 className="mb-10 font-display text-h3 font-semibold">{title}</h2>
        {children}
      </div>
    </section>
  );
}

export default function KitPage() {
  return (
    <SiteShell audience="customer">
      <div className="container-hl pt-[calc(var(--header-h)+64px)] pb-12">
        <SectionHeading as="h1" title="Kit" lead="Every token, button, logo variant and type size. Add ?guides to the URL to see the header centre line." />
      </div>

      <Block id="colours" title="Colours">
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {colours.map(([name, hex, use]) => (
            <li key={name} className="overflow-hidden rounded-card bg-card ring-1 ring-line">
              <div className="h-24" style={{ background: hex }} />
              <div className="p-4">
                <p className="font-medium">{name}</p>
                <p className="nums text-label text-ink-3">{hex}</p>
                <p className="mt-1 text-label text-ink-2">{use}</p>
              </div>
            </li>
          ))}
        </ul>
      </Block>

      <Block id="type" title="Type">
        <ul className="grid gap-10">
          {type.map(([cls, label, sample]) => (
            <li key={cls} className="grid gap-2 md:grid-cols-[180px_1fr] md:items-baseline md:gap-8">
              <p className="text-label text-ink-3">
                {label} · <code>{cls}</code>
              </p>
              <p className={`${cls} ${['text-hero', 'text-h2', 'text-statement', 'text-h3'].includes(cls) ? 'font-display font-semibold' : ''}`}>
                {sample}
              </p>
            </li>
          ))}
        </ul>
      </Block>

      <Block id="buttons" title="Buttons and tags">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="flex flex-wrap items-center gap-3 rounded-card bg-card p-8 ring-1 ring-line">
            {buttons.map((v) => (
              <Button key={v} variant={v}>
                {v === 'gold' ? 'Get early access' : v === 'emerald' ? 'Choose Lane Pro' : v === 'ink' ? 'Book a demo' : 'See how it works'}
              </Button>
            ))}
            <Button variant="emerald" size="sm">
              Small
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-card bg-night p-8 text-white">
            {buttons.map((v) => (
              <Button key={v} variant={v}>
                {v === 'gold' ? 'Get early access' : v === 'emerald' ? 'Choose Lane Pro' : v === 'ink' ? 'Book a demo' : 'See how it works'}
              </Button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-card bg-card p-8 ring-1 ring-line">
            <Tag>Sample</Tag>
            <Tag tone="gold">Best value</Tag>
            <Tag tone="line">Illustrative data</Tag>
          </div>
          <div className="flex flex-wrap items-center gap-3 rounded-card bg-night p-8">
            <Tag tone="night">Coming soon</Tag>
            <Tag tone="gold">Best value</Tag>
          </div>
        </div>
      </Block>

      <Block id="headings" title="Section heading">
        <div className="grid gap-10 md:grid-cols-2">
          <SectionHeading title="Collect places, not just points" lead="Every place runs its own programme. Your points stay there, and you decide when they become a pass." />
          <div className="rounded-card-lg bg-night p-10">
            <SectionHeading onNight tag={<Tag tone="night">Coming soon</Tag>} title="Found your spot? Get there" />
          </div>
        </div>
      </Block>

      <Block id="logos" title="Logo variants (trimmed viewBox, sized by height)">
        <ul className="grid gap-4 md:grid-cols-2">
          {logoRows.map((row) => {
            const s = logoSize(row.variant, row.size);
            return (
              <li key={row.variant} className={`flex flex-col gap-5 rounded-card p-8 ${row.night ? 'bg-night text-white' : 'bg-card ring-1 ring-line'}`}>
                {/* The dashed outline is the trimmed box: artwork must touch every edge */}
                <div className="self-start outline outline-1 outline-offset-0 outline-sos/60 outline-dashed">
                  <Logo variant={row.variant} {...row.size} />
                </div>
                <div className={`text-label ${row.night ? 'text-white/70' : 'text-ink-2'}`}>
                  <p className="font-medium">{row.variant}</p>
                  <p>{row.use}</p>
                  <p className="nums">
                    {s.width.toFixed(1)} × {s.height.toFixed(1)} px · viewBox {logoArt[row.variant].viewBox.join(' ')}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </Block>

      <Block id="content" title="Content data">
        <div className="grid gap-10 md:grid-cols-2">
          <ul className="grid gap-2">
            {categories.map((c) => (
              <li key={c.slug} className="rounded-control bg-card px-4 py-3 ring-1 ring-line">
                <span className="font-medium">{c.name}</span> <span className="text-ink-2">· {c.line}</span>
                {c.types && <span className="block text-label text-ink-3">{c.types}</span>}
              </li>
            ))}
          </ul>
          <ul className="grid gap-2">
            {plans.map((p) => (
              <li key={p.id} className={`nums rounded-control px-4 py-3 ${p.featured ? 'bg-night text-white' : 'bg-card ring-1 ring-line'}`}>
                <span className="font-medium">{p.name}</span> · {p.price} · {p.perDay}
              </li>
            ))}
          </ul>
        </div>
      </Block>

      <Block id="canvas" title="3D canvas and anchors">
        <p className="mb-6 max-w-[60ch] text-ink-2">
          The global canvas loads only when a page registers a view, after the browser is idle. The gold WebGL outline should sit exactly on the dashed box while
          you scroll and resize.
        </p>
        <AnchorDemo />
      </Block>

      <Block id="demos" title="Product demos (stageshow parts, phase 2.5)">
        <DemoKit />
      </Block>
    </SiteShell>
  );
}
