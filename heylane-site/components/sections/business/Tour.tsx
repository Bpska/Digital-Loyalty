'use client';

import { useRef } from 'react';
import { Check, LayoutDashboard, MapPin, MessageCircle, Package, Receipt, Ticket, Users } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Avatar, type AvatarTone } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { PassCard } from '@/components/pass/PassCard';
import { Stage } from '@/components/demos/Stage';
import { Bubble, Chip, Count, Thread, Window } from '@/components/demos/parts';
import { StepDots, StepList, usePinnedSteps } from '@/components/demos/PinnedSteps';
import { businessHome } from '@/content/copy/business-home';
import { samplePass } from '@/content/plans';
import { ease, gsap, motion } from '@/lib/gsap';
import { cn } from '@/lib/cn';

const { tour } = businessHome;
const bill = businessHome.hero.demo;
const dash = businessHome.hero.dashboard;
const RAIL = [Receipt, Package, Users, MessageCircle, Ticket, LayoutDashboard];
const [ITEM_A, ITEM_B] = bill.menu;
const TOTAL = (ITEM_A?.price ?? 0) + (ITEM_B?.price ?? 0);

/**
 * "It starts with billing" (docs/08 → Business homepage, 4): one pinned window, six steps —
 * Billing → Stock → Customers → HeyLane Chat → Passes → Dashboard. Each step is a short
 * stageshow beat in the same window (0.45s screen change, then the beat), with label snapping.
 * Every screen says which plan it belongs to, inside the window.
 */
export function Tour() {
  const section = useRef<HTMLElement>(null);
  const beat = useRef<gsap.core.Timeline | null>(null);

  const onStep = (i: number, instant: boolean) => {
    const root = section.current;
    if (!root) return;
    const q = (sel: string) => gsap.utils.toArray<HTMLElement>(sel, root);
    const d = instant ? 0 : motion.beat;
    q('[data-tour-screen]').forEach((s) => {
      const j = Number(s.dataset.tourScreen);
      if (j === i) gsap.fromTo(s, { autoAlpha: instant ? 1 : 0, y: instant ? 0 : 16 }, { autoAlpha: 1, y: 0, duration: d, ease: ease.travel, overwrite: true });
      else gsap.to(s, { autoAlpha: 0, y: instant ? 0 : -12, duration: instant ? 0 : d * 0.8, ease: ease.travel, overwrite: true });
    });
    q('[data-rail]').forEach((r) => r.classList.toggle('is-on', Number(r.dataset.rail) === i));
    q('[data-plan]').forEach((p) => (p.textContent = tour.steps[i]?.plan ?? ''));
    q('[data-screen-name]').forEach((p) => (p.textContent = tour.steps[i]?.name ?? ''));

    // The beat for this screen, from its start. Instant (reduced motion, refresh): its end state.
    beat.current?.kill();
    const tl = gsap.timeline({ delay: instant ? 0 : 0.25 });
    const scr = (sel: string) => q(`[data-tour-screen="${i}"] ${sel}`);
    const roll = (el: HTMLElement | undefined, from: number, to: number, at: number, prefix = '') => {
      const v = el?.querySelector('[data-count-value]') ?? el;
      if (!v) return;
      const o = { n: from };
      tl.fromTo(o, { n: from }, { n: to, duration: 0.8, ease: 'power2.inOut', onUpdate: () => void (v.textContent = prefix + Math.round(o.n).toLocaleString('en-IN')) }, at);
    };
    if (i === 0) {
      tl.fromTo(scr('[data-b-line]'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: motion.beat, ease: ease.entrance, stagger: 0.35 }, 0);
      roll(scr('[data-b-total]')[0], 0, TOTAL, 0.1);
    } else if (i === 1) {
      tl.fromTo(scr('[data-level]'), { scaleX: 0 }, { scaleX: 1, duration: 0.8, ease: 'expo.out', stagger: 0.08 }, 0);
      tl.fromTo(scr('[data-low]'), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: motion.beat, ease: ease.entrance }, 0.6);
    } else if (i === 2) {
      tl.fromTo(scr('[data-c-row]'), { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: motion.beat, ease: ease.entrance, stagger: 0.08 }, 0);
      tl.fromTo(scr('[data-c-new]'), { backgroundColor: '#DEE2DC' }, { backgroundColor: '#007F5F', duration: 0.3, ease: 'power2.inOut' }, 0.8);
      roll(scr('[data-c-visits]')[0], 4, 5, 0.8);
    } else if (i === 3) {
      tl.fromTo(scr('[data-m]'), { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: motion.beat, ease: ease.entrance, stagger: 0.9 }, 0);
    } else if (i === 4) {
      roll(scr('[data-p-members]')[0], tour.passMembersFrom, tour.passMembersTo, 0.2);
      tl.fromTo(scr('[data-p-bar]'), { scaleX: tour.passMembersFrom / 50 }, { scaleX: tour.passMembersTo / 50, duration: 0.8, ease: 'power2.inOut' }, 0.2);
    } else if (i === 5) {
      tl.fromTo(scr('[data-d-reveal]'), { scaleX: 1 }, { scaleX: 0, duration: 1.2, ease: 'power2.inOut' }, 0);
    }
    if (instant) tl.progress(1);
    beat.current = tl;
  };

  const { active, goTo, reduced } = usePinnedSteps({ section, count: tour.steps.length, perStep: 0.55, onStep, id: 'tour-pin' });

  return (
    <section id="tour" ref={section} aria-labelledby="tour-h" className={cn('tour bg-paper', reduced ? 'is-static' : 'h-pin')}>
      <div className="tour-grid container-hl">
        <div>
          <h2 id="tour-h" className="font-display text-h2 font-semibold">
            {tour.title}
          </h2>
          <p className="mt-4 text-lead text-ink-2 max-md:hidden">{tour.lead}</p>
          <StepList steps={tour.steps} active={active} onSelect={goTo} className="mt-8 max-md:hidden" />
          <div className="mt-3 md:hidden">
            <StepDots count={tour.steps.length} active={active} onSelect={goTo} labels={tour.steps.map((s) => s.name)} />
            <p className="min-h-[48px] text-ink-2" aria-live="polite">
              <b className="font-semibold text-ink">{tour.steps[active]?.name}.</b> {tour.steps[active]?.line}
            </p>
          </div>
        </div>
        {/* The window runs off the right edge of the screen on desktop (stageshow → Frame it) */}
        <Stage
          width={880}
          height={520}
          compact={{ width: 358, height: 540, below: 600 }}
          label={tour.label}
          build={() => {}}
          playback={false}
          className="tour-bleed"
        >
          {(compact) => <TourWindow compact={compact} />}
        </Stage>
      </div>
    </section>
  );
}

function TourWindow({ compact }: { compact: boolean }) {
  return (
    <Window
      title={tour.window}
      aside={<Tag tone="line">{tour.illustrative}</Tag>}
      className={cn('absolute inset-0', !compact && 'rounded-r-none')}
      bodyClassName={cn('grid', !compact && 'grid-cols-[68px_1fr]')}
    >
      {!compact && (
        <nav className="flex flex-col items-center gap-1.5 border-r border-line bg-[#FAFAF7] pt-4">
          <span className="mb-3">
            <Logo variant="symbol-small" height={26} label={null} />
          </span>
          {RAIL.map((I, i) => (
            <span key={i} data-rail={i} className={cn('tour-rail grid size-10 place-items-center rounded-xl text-ink-3', i === 0 && 'is-on')}>
              <Icon icon={I} size={20} />
            </span>
          ))}
        </nav>
      )}
      <div className="relative flex min-w-0 flex-col">
        <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-5">
          <b data-screen-name className="font-display text-[19px] font-semibold tracking-[-0.02em]">
            {tour.steps[0]?.name}
          </b>
          <Chip tone="line" className="py-1.5">
            <span data-plan>{tour.steps[0]?.plan}</span>
          </Chip>
        </div>
        <div className="relative flex-1">
          <div data-tour-screen={0} className="tour-screen">
            <BillingScreen compact={compact} />
          </div>
          <div data-tour-screen={1} className="tour-screen">
            <StockScreen />
          </div>
          <div data-tour-screen={2} className="tour-screen">
            <CustomersScreen compact={compact} />
          </div>
          <div data-tour-screen={3} className="tour-screen">
            <ChatScreen />
          </div>
          <div data-tour-screen={4} className="tour-screen">
            <PassesScreen compact={compact} />
          </div>
          <div data-tour-screen={5} className="tour-screen">
            <DashboardScreen compact={compact} />
          </div>
        </div>
      </div>
    </Window>
  );
}

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;

function BillingScreen({ compact }: { compact: boolean }) {
  return (
    <div className={cn('grid h-full', !compact && 'grid-cols-[1fr_300px]')}>
      {!compact && (
        <div className="grid grid-cols-2 content-start gap-2.5 p-5">
          {bill.menu.map((m, i) => (
            <div key={m.name} className={cn('flex h-[78px] flex-col justify-between rounded-2xl p-3.5', i < 2 ? 'bg-paper' : 'bg-[#F8F8F5]')}>
              <b className={cn('text-[15px] leading-tight font-semibold', i >= 2 && 'text-ink-2')}>{m.name}</b>
              <span className="text-[14px] text-ink-3 nums">{rupees(m.price)}</span>
            </div>
          ))}
        </div>
      )}
      <div className={cn('flex flex-col bg-[#FAFAF7] p-5', !compact && 'border-l border-line')}>
        <div className="flex items-center gap-2.5 rounded-2xl bg-card p-2.5 shadow-[0_0_0_1px_var(--color-line)]">
          <Avatar initials={bill.customer.initials} tone="emerald" className="size-9 text-[12px]" />
          <b className="flex-1 text-[15px] font-semibold">{bill.customer.name}</b>
          <Chip tone="night">{bill.member}</Chip>
        </div>
        <ul className="mt-3">
          {[ITEM_A, ITEM_B].map((m) =>
            m ? (
              <li key={m.name} data-b-line className="flex justify-between border-b border-line py-3 text-[15px]">
                <span>{m.name}</span>
                <span className="nums">{rupees(m.price)}</span>
              </li>
            ) : null,
          )}
        </ul>
        <div className="mt-auto flex items-baseline justify-between pt-3">
          <span className="text-[14px] text-ink-3">{bill.total}</span>
          <span data-b-total className="font-display text-[28px] leading-none font-semibold tracking-[-0.02em] nums">
            ₹<span data-count-value>{TOTAL.toLocaleString('en-IN')}</span>
          </span>
        </div>
        <span className="mt-3.5 grid h-[52px] place-items-center rounded-2xl bg-emerald text-[16px] font-semibold text-white">
          {bill.charge} {rupees(TOTAL)}
        </span>
      </div>
    </div>
  );
}

function StockScreen() {
  const max = 20;
  return (
    <div className="p-5">
      <div className="grid grid-cols-[1fr_auto_88px] gap-4 px-1 pb-2 text-[13px] text-ink-3">
        <span>Item</span>
        <span>In stock</span>
        <span />
      </div>
      {tour.stock.map((s) => (
        <div key={s.name} className="grid grid-cols-[1fr_auto_88px] items-center gap-4 border-t border-line px-1 py-3.5">
          <span className="min-w-0">
            <b className="block text-[15px] font-semibold">{s.name}</b>
            <small className="text-[13px] text-ink-3">{s.unit}</small>
          </span>
          <span className="flex items-center gap-2 text-[15px] font-semibold nums">
            {s.low && (
              <span data-low>
                <Chip tone="gold">{tour.low}</Chip>
              </span>
            )}
            {s.qty}
          </span>
          <i className="block h-1.5 overflow-hidden rounded-full bg-[#EEF1EC]">
            <i data-level className={cn('block h-full origin-left rounded-full', s.low ? 'bg-gold-deep' : 'bg-emerald')} style={{ width: `${(s.qty / max) * 100}%` }} />
          </i>
        </div>
      ))}
    </div>
  );
}

function CustomersScreen({ compact }: { compact: boolean }) {
  return (
    <div className="p-5">
      {tour.customers.map((c, k) => (
        <div key={c.initials} data-c-row className={cn('grid grid-cols-[40px_1fr_auto] items-center gap-3 border-t border-line py-3.5 first:border-t-0', k === 0 && 'rounded-2xl bg-paper px-3 first:border-t-0')}>
          <Avatar initials={c.initials} tone={c.tone as AvatarTone} className="size-10 text-[13px]" />
          <span className="min-w-0">
            <b className="flex items-center gap-2 text-[15px] font-semibold">
              {c.name}
              {c.member && <Chip tone="night">{tour.memberWord}</Chip>}
            </b>
            <small className="block truncate text-[13px] text-ink-3">{c.note}</small>
          </span>
          <span className="flex items-center gap-3">
            {!compact && (
              <span className="flex gap-1" aria-hidden>
                {Array.from({ length: 5 }, (_, j) => (
                  <i key={j} {...(k === 0 && j === 4 ? { 'data-c-new': '' } : {})} className={cn('block size-2 rounded-full', j < c.visits ? 'bg-emerald' : 'bg-line')} />
                ))}
              </span>
            )}
            <span className="text-[13px] text-ink-2 nums">
              <b {...(k === 0 ? { 'data-c-visits': '' } : {})} className="font-semibold text-ink">
                <span data-count-value>{c.visits}</span>
              </b>{' '}
              {tour.visitsWord}
            </span>
          </span>
        </div>
      ))}
    </div>
  );
}

function ChatScreen() {
  const c = tour.customers[0];
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-line px-5 py-3">
        <Avatar initials={c?.initials ?? 'AR'} tone="emerald" className="size-10 text-[13px]" />
        <span>
          <b className="block text-[15px] font-semibold">{c?.name}</b>
          <span className="mt-1 flex gap-1.5">
            <Chip>
              {c?.visits} {tour.visitsWord}
            </Chip>
            <Chip tone="night">{tour.memberWord}</Chip>
          </span>
        </span>
      </div>
      <Thread className="flex-1 justify-end p-5">
        <Bubble from="them" data-m>
          {tour.chatAsk}
        </Bubble>
        <Bubble from="me" data-m>
          {tour.chatReply}
        </Bubble>
      </Thread>
    </div>
  );
}

function PassesScreen({ compact }: { compact: boolean }) {
  return (
    <div className={cn('grid h-full content-start gap-5 p-5', !compact && 'grid-cols-[1.1fr_1fr] content-center')}>
      <PassCard
        variant="cafe"
        name={tour.passName}
        kind={`Member pass · ${samplePass.validity}`}
        benefit={samplePass.benefit}
        className="min-h-[200px] rounded-3xl p-6 [--pass-benefit:20px] [--pass-name:22px]"
        footer={
          <>
            <span>{tour.sample}</span>
            <span>{samplePass.points.toLocaleString('en-IN')} pts</span>
          </>
        }
      />
      <div className="rounded-2xl bg-paper p-5">
        <span className="text-[14px] text-ink-3">{tour.passMembers}</span>
        <p className="mt-1 flex items-baseline gap-2">
          <Count data-p-members value={tour.passMembersTo} minCh={2} className="font-display text-[44px] leading-none font-semibold tracking-[-0.03em]" />
          <span className="text-[14px] text-ink-2">{tour.passMembersOf}</span>
        </p>
        <i className="mt-4 block h-2 overflow-hidden rounded-full bg-[#E6E9E3]">
          <i data-p-bar className="block h-full w-full origin-left rounded-full bg-emerald" style={{ transform: `scaleX(${tour.passMembersTo / 50})` }} />
        </i>
        <p className="mt-4 flex items-center gap-2 text-[14px] text-ink-2">
          <Icon icon={Check} size={18} className="text-emerald" />
          Minimum bill {samplePass.minimumBill}
        </p>
        <p className="mt-2.5 flex items-center gap-2 text-[14px] text-ink-2">
          <Icon icon={MapPin} size={18} className="text-emerald" />
          {tour.offersLine}
        </p>
      </div>
    </div>
  );
}

const W = 400;
const H = 120;
const pts = dash.chart.map((v, i) => [(i / (dash.chart.length - 1)) * W, H - 8 - (v / 60) * (H - 16)] as const);
const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');

function DashboardScreen({ compact }: { compact: boolean }) {
  return (
    <div className="flex h-full flex-col gap-4 p-5">
      <dl className="grid grid-cols-3 gap-2.5">
        {dash.stats.map((s) => (
          <div key={s.label} className="flex flex-col rounded-2xl bg-paper p-3.5">
            <dt className="order-1 text-[12px] text-ink-3">{s.label}</dt>
            <dd className="order-2 mt-1 font-display text-[30px] leading-[1.1] font-semibold tracking-[-0.03em] nums">{s.value}</dd>
            {!compact && <dd className="order-3 text-[12px] leading-snug text-ink-2">{s.note}</dd>}
          </div>
        ))}
      </dl>
      <div className="flex flex-1 flex-col rounded-2xl border border-line p-4">
        <div className="flex items-center justify-between text-[13px]">
          <b className="font-semibold text-ink-2">
            {tour.dashTitle} · <span className="font-normal text-ink-3">{tour.dashSub}</span>
          </b>
          <Chip tone="line">{tour.sample}</Chip>
        </div>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden className="mt-3 block w-full flex-1">
          {[0.25, 0.5, 0.75].map((f) => (
            <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke="var(--color-line)" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          ))}
          <path d={`${line} V ${H} H 0 Z`} fill="var(--color-emerald)" fillOpacity={0.08} />
          <path d={line} fill="none" stroke="var(--color-emerald)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <rect data-d-reveal x={-4} y={0} width={W + 8} height={H} fill="var(--color-card)" style={{ transformBox: 'fill-box', transformOrigin: 'right center', transform: 'scaleX(0)' }} />
        </svg>
      </div>
    </div>
  );
}
