import Link from '@/components/ui/Link';
import type { JSX } from 'react';
import { Check } from 'lucide-react';
import { BlueOcean } from '@/components/sections/business/BlueOcean';
import { Builder } from '@/components/sections/business/Builder';
import { Plans } from '@/components/sections/business/Plans';
import { ReturnLoop } from '@/components/sections/business/ReturnLoop';
import { Tour } from '@/components/sections/business/Tour';
import { Rides } from '@/components/sections/customer/Rides';
import { RolloutSteps } from '@/components/sections/customer/RolloutSteps';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { Tick } from '@/components/ui/Tick';
import type { Block, SectionKey } from '@/content/pages/types';
import { siteHref, type Audience } from '@/lib/site';
import { cn } from '@/lib/cn';
import { DemoSlot } from './DemoSlot';
import { ButtonRow, pageH2 } from './links';

const SECTIONS: Record<SectionKey, () => JSX.Element> = {
  'blue-ocean': BlueOcean,
  tour: Tour,
  'return-loop': ReturnLoop,
  builder: Builder,
  // On an inner page the plan buttons go to the demo form, since the home's #founding section is not there
  plans: () => <Plans demoHref={siteHref('business', '/book-demo/')} />,
  rides: Rides,
};

type Surface = 'paper' | 'card';
type SimpleBlock = Exclude<Block, { type: 'section' }>;

/**
 * The body of a page: blocks in reading order (content/pages/types.ts → Block). Sections
 * alternate paper and white by themselves, starting with `start` (the colour after the hero).
 * One orchestrated moment per section stays the rule (docs/08): blocks add no scroll motion of
 * their own, and the demos play when in view.
 */
export function Blocks({ blocks, audience, start = 'card' }: { blocks: Block[]; audience: Audience; start?: Surface }) {
  // The surface of each simple block: alternate, skipping whole homepage sections (they bring their own)
  const surfaces: Surface[] = [];
  let next: Surface = start;
  for (const b of blocks) {
    surfaces.push(next);
    if (b.type !== 'section') next = next === 'card' ? 'paper' : 'card';
  }
  return (
    <>
      {blocks.map((b, i) => {
        if (b.type === 'section') {
          const Section = SECTIONS[b.name];
          return <Section key={i} />;
        }
        return <BlockView key={i} block={b} index={i} surface={surfaces[i] ?? 'paper'} audience={audience} />;
      })}
    </>
  );
}

function BlockView({ block: b, index, surface, audience }: { block: SimpleBlock; index: number; surface: Surface; audience: Audience }) {
  const hid = `b${index}-h`;
  const onCard = surface === 'card';
  // Cards sit on the other colour
  const inner = onCard ? 'bg-paper' : 'bg-card';

  return (
    <section id={'id' in b ? b.id : undefined} aria-labelledby={hid} className={cn('py-20 md:py-28', onCard ? 'bg-card' : 'bg-paper')}>
      <div className="container-hl">
        {b.type === 'split' && (
          <div className="grid items-center gap-12 md:grid-cols-2 md:gap-20">
            <div className={cn(b.flip && 'md:order-2')}>
              {b.tag && <Tag className="mb-5">{b.tag}</Tag>}
              <h2 id={hid} className={pageH2}>
                {b.title}
              </h2>
              <p className="mt-6 max-w-[46ch] text-lead text-ink-2">{b.body}</p>
              {b.points && (
                <ul className="mt-8 grid gap-3">
                  {b.points.map((p) => (
                    <li key={p} className="flex items-start gap-3">
                      <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-mint text-emerald">
                        <Icon icon={Check} size={18} />
                      </span>
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
            <div className={cn('min-w-0', b.flip && 'md:order-1')}>{b.demo && <DemoSlot demo={b.demo} />}</div>
          </div>
        )}

        {b.type === 'cards' && (
          <>
            <Heading id={hid} title={b.title} lead={b.lead} />
            <ul className={cn('mt-12 grid gap-4 md:mt-14', b.columns === 2 ? 'md:grid-cols-2' : 'md:grid-cols-3')}>
              {b.items.map((c) => (
                <li key={c.title} className={cn('flex flex-col rounded-card-lg p-7 md:p-8', inner)}>
                  <h3 className="font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] md:text-[24px]">{c.title}</h3>
                  <p className="mt-3 text-ink-2">{c.body}</p>
                  {c.link && (
                    <Link href={siteHref(c.link.audience ?? audience, c.link.href)} className="link-draw mt-6 self-start pb-0.5 font-semibold text-emerald-deep">
                      {c.link.label}
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}

        {b.type === 'steps' && (
          <>
            <Heading id={hid} title={b.title} lead={b.lead} />
            <ol className="mt-12 grid gap-x-8 md:mt-14 md:grid-cols-3">
              {b.items.map((s, k) => (
                <li key={s.title} className="border-t border-line py-6">
                  <span aria-hidden className="block font-display text-[15px] font-semibold text-emerald-deep nums">
                    {String(k + 1).padStart(2, '0')}
                  </span>
                  <b className="mt-2 block font-display text-[22px] leading-tight font-semibold tracking-[-0.015em]">{s.title}</b>
                  <span className="mt-2 block text-ink-2">{s.body}</span>
                </li>
              ))}
            </ol>
          </>
        )}

        {b.type === 'compare' && (
          <div className="grid items-center gap-12 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
            <div>
              <h2 id={hid} className={pageH2}>
                {b.title}
              </h2>
              {b.lead && <p className="mt-6 max-w-[44ch] text-lead text-ink-2">{b.lead}</p>}
              <table className="mt-9 w-full border-collapse text-base">
                <thead>
                  <tr>
                    <td />
                    <th scope="col" className="w-[88px] px-1 pb-2.5 text-center align-bottom text-[13px] leading-tight font-semibold text-ink-3 sm:w-[132px]">
                      {b.labels.other}
                    </th>
                    <th scope="col" className="w-[88px] px-1 pb-2.5 text-center align-bottom text-[13px] leading-tight font-semibold text-emerald-deep sm:w-[132px]">
                      {b.labels.ours}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {b.rows.map((r) => (
                    <tr key={r.label}>
                      <th scope="row" className="border-t border-line py-3 pr-3 text-left font-normal text-ink-2">
                        {r.label}
                      </th>
                      <td className="border-t border-line px-1 py-3 text-center">
                        <Tick on={r.other} label={r.other ? b.labels.included : b.labels.notIncluded} />
                      </td>
                      <td className="border-t border-line px-1 py-3 text-center">
                        <Tick on label={b.labels.included} />
                        {r.sub && <span className="block text-[12px] leading-tight font-semibold text-gold-deep">{r.sub}</span>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="min-w-0">{b.demo && <DemoSlot demo={b.demo} />}</div>
          </div>
        )}

        {b.type === 'rollout' && (
          <>
            <Heading id={hid} title={b.title} lead={b.lead} />
            <RolloutSteps steps={b.steps} className="mt-12 md:mt-14" />
          </>
        )}

        {b.type === 'cta' && (
          <div className="flex flex-col items-start gap-8 rounded-card-lg bg-night px-7 py-10 text-white md:flex-row md:items-center md:justify-between md:gap-12 md:px-14 md:py-14">
            <div>
              <h2 id={hid} className={cn(pageH2, 'max-w-[22ch]')}>
                {b.title}
              </h2>
              {b.body && <p className="mt-4 max-w-[48ch] text-lead text-white/75">{b.body}</p>}
            </div>
            <ButtonRow links={b.links} audience={audience} onNight className="flex shrink-0 flex-wrap gap-3" />
          </div>
        )}
      </div>
    </section>
  );
}

function Heading({ id, title, lead }: { id: string; title: string; lead?: string }) {
  return (
    <div className="grid gap-6 md:grid-cols-[1.1fr_0.9fr] md:items-end md:gap-16">
      <h2 id={id} className={pageH2}>
        {title}
      </h2>
      {lead && <p className="max-w-[44ch] text-lead text-ink-2">{lead}</p>}
    </div>
  );
}
