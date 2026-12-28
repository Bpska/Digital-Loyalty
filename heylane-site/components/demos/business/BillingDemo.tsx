'use client';

import { Check, LayoutDashboard, MessageCircle, Package, Plus, Receipt, Search, Ticket, Users } from 'lucide-react';
import { Logo } from '@/components/brand/Logo';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { businessHome } from '@/content/copy/business-home';
import { cn } from '@/lib/cn';
import { ease } from '@/lib/gsap';
import { Stage, type StageBuild } from '../Stage';
import { count, enter, leave, moveTo, placeAt, press } from '../choreo';
import { Count, Cursor, Toast, Window } from '../parts';

const d = businessHome.hero.demo;
const NAV_ICONS = [Receipt, Package, Users, MessageCircle, Ticket, LayoutDashboard];
const [ITEM_A, ITEM_B] = d.menu;
const TOTAL = (ITEM_A?.price ?? 0) + (ITEM_B?.price ?? 0);
const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

/**
 * The business hero demo (docs/08 → Business homepage, 1; the Trojan horse): a café bill is
 * built at the counter, charged, and the customer is recognised as a regular.
 *
 * Story (≈13s loop): the pointer adds two menu items → the total rolls to ₹420 → "Charge ₹420"
 * → the button turns to "Paid" → a toast: "Ananya R. · 5th visit · points added", rising from the total row → her pass badge
 * lights → hold → the same button now reads "New bill"; pressing it clears the bill (the cause
 * of the reset). Poster: the toast frame.
 *
 * Markup is authored in the poster state, so the server render and reduced motion show it.
 */
export function BillingDemo({ className }: { className?: string }) {
  const build: StageBuild = ({ tl, q, at, compact }) => {
    const cursor = q('[data-cursor]')[0] ?? null;
    const lines = q('[data-line]');
    const total = q('[data-total]')[0] ?? null;
    const chargeAmt = q('[data-charge-amt]')[0] ?? null;
    const btn = q('[data-charge]')[0] ?? null;
    const lblCharge = q('[data-lbl="charge"]');
    const lblPaid = q('[data-lbl="paid"]');
    const lblNew = q('[data-lbl="new"]');
    const toast = q('[data-toast]');
    const pass = q('[data-pass]');
    const tileA = at('[data-target="item-0"]');
    const tileB = at('[data-target="item-1"]');
    const charge = at('[data-target="charge"]');
    // The pointer rests just inside the target, never on its label's first letter
    const off = compact ? { x: 2, y: 2 } : { x: -26, y: 4 };
    const offBtn = { x: 34, y: 2 };

    // Start: an empty bill, the button reads "Charge ₹0", the pointer on the button it just pressed
    tl.set(lines, { autoAlpha: 0, y: 0 }, 0)
      .set(toast, { autoAlpha: 0, y: 14 }, 0)
      .set(lblCharge, { autoAlpha: 1, y: 0 }, 0)
      .set([lblPaid, lblNew], { autoAlpha: 0, y: 8 }, 0)
      .set(btn, { backgroundColor: '#007F5F' }, 0)
      .set(pass, { backgroundColor: 'rgba(0,0,0,0)', color: '#4A5651', boxShadow: 'inset 0 0 0 1px #DEE2DC' }, 0);
    placeAt(tl, cursor, charge, 0, offBtn);

    // Two items
    moveTo(tl, cursor, tileA, 0.4, 0.8, off);
    press(tl, cursor, 1.25);
    enter(tl, lines[0] ?? null, 1.32, 10);
    count(tl, total, 0, ITEM_A?.price ?? 0, 1.32, 0.5);
    count(tl, chargeAmt, 0, ITEM_A?.price ?? 0, 1.32, 0.5);
    moveTo(tl, cursor, tileB, 1.9, 0.7, off);
    press(tl, cursor, 2.65);
    enter(tl, lines[1] ?? null, 2.72, 10);
    count(tl, total, ITEM_A?.price ?? 0, TOTAL, 2.72, 0.6);
    count(tl, chargeAmt, ITEM_A?.price ?? 0, TOTAL, 2.72, 0.6);

    // Charge
    moveTo(tl, cursor, charge, 3.5, 0.8, offBtn);
    press(tl, cursor, 4.35);
    tl.to(btn, { backgroundColor: '#0D1714', duration: 0.3, ease: ease.travel }, 4.45)
      .to(lblCharge, { autoAlpha: 0, y: -8, duration: 0.25, ease: 'power2.inOut' }, 4.45)
      .to(lblPaid, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'expo.out' }, 4.6);

    // Recognised: the toast, then the pass badge
    // Rises out of the total row (it starts 14px lower, at the total)
    enter(tl, toast, 4.9, 14, 0.45);
    tl.to(pass, { backgroundColor: '#0B3328', color: '#FFFFFF', boxShadow: 'inset 0 0 0 1px #0B3328', duration: 0.4, ease: 'power2.inOut' }, 5.25);
    tl.addLabel('poster', 6);

    // The button offers the next bill
    tl.to(lblPaid, { autoAlpha: 0, y: -8, duration: 0.25, ease: 'power2.inOut' }, 9.6)
      .to(lblNew, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'expo.out' }, 9.75)
      .to(btn, { backgroundColor: '#007F5F', duration: 0.3, ease: 'power2.inOut' }, 9.6);

    // Pressing "New bill" clears it: the cause of the reset
    press(tl, cursor, 11.2);
    leave(tl, toast, 11.3, 8);
    leave(tl, [...lines].reverse(), 11.3, -6, 0.3);
    count(tl, total, TOTAL, 0, 11.3, 0.5);
    count(tl, chargeAmt, TOTAL, 0, 11.3, 0.5);
    tl.to(pass, { backgroundColor: 'rgba(0,0,0,0)', color: '#4A5651', boxShadow: 'inset 0 0 0 1px #DEE2DC', duration: 0.35, ease: 'power2.inOut' }, 11.3)
      .to(lblNew, { autoAlpha: 0, y: -8, duration: 0.25, ease: 'power2.inOut' }, 11.4)
      .to(lblCharge, { autoAlpha: 1, y: 0, duration: 0.35, ease: 'expo.out' }, 11.55)
      .to({}, { duration: 0.9 }, 11.9);
  };

  return (
    <Stage
      width={800}
      height={500}
      compact={{ width: 358, height: 690, below: 560 }}
      label={d.label}
      build={build}
      className={className}
      controlsClassName="left-3 bottom-3 max-[559px]:left-auto max-[559px]:right-0 max-[559px]:bottom-0"
    >
      {(compact) => (compact ? <Compact /> : <Wide />)}
    </Stage>
  );
}

function TitleAside() {
  return <Tag tone="line">{d.illustrative}</Tag>;
}

function Wide() {
  return (
    <>
      <Window title={d.window} aside={<TitleAside />} className="absolute inset-0 rounded-r-none" bodyClassName="grid grid-cols-[68px_1fr_290px]">
        <nav className="flex flex-col items-center gap-1.5 border-r border-line bg-[#FAFAF7] pt-4">
          <span className="mb-3">
            <Logo variant="symbol-small" height={26} label={null} />
          </span>
          {NAV_ICONS.map((I, i) => (
            <span key={d.nav[i]} className={cn('grid size-10 place-items-center rounded-xl', i === 0 ? 'bg-mint text-emerald-deep' : 'text-ink-3')}>
              <Icon icon={I} size={20} />
            </span>
          ))}
        </nav>

        <div className="flex min-w-0 flex-col gap-4 p-5">
          <div className="flex items-center justify-between">
            <b className="font-display text-[22px] font-semibold tracking-[-0.02em]">{d.menuTitle}</b>
          </div>
          <div className="flex h-11 items-center gap-2.5 rounded-xl bg-paper px-3.5 text-[14px] text-ink-3">
            <Icon icon={Search} size={18} />
            {d.search}
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {d.menu.map((m, i) => (
              <div key={m.name} data-target={`item-${i}`} className={cn('flex h-[86px] flex-col justify-between rounded-2xl p-3.5', i < 2 ? 'bg-paper' : 'bg-[#F8F8F5]')}>
                <b className={cn('text-[15px] leading-tight font-semibold', i >= 2 && 'text-ink-2')}>{m.name}</b>
                <span className="flex items-center justify-between text-[14px] text-ink-3 nums">
                  {rupees(m.price)}
                  <span className="grid size-7 place-items-center rounded-full bg-card text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
                    <Icon icon={Plus} size={18} className="size-4" />
                  </span>
                </span>
              </div>
            ))}
          </div>
        </div>

        <Bill />
      </Window>
      <Cursor />
    </>
  );
}

function Bill({ compact }: { compact?: boolean }) {
  return (
    <div className={cn('flex min-w-0 flex-col bg-[#FAFAF7] p-5', !compact && 'border-l border-line', compact && 'flex-1 border-t border-line p-4')}>
      <div className="flex items-center justify-between">
        <b className="font-display text-[19px] font-semibold tracking-[-0.02em]">{d.billTitle}</b>
      </div>
      <div className="mt-3.5 flex items-center gap-2.5 rounded-2xl bg-card p-2.5 shadow-[0_0_0_1px_var(--color-line)]">
        <Avatar initials={d.customer.initials} tone="emerald" className="size-9 text-[12px]" />
        <b className="min-w-0 flex-1 truncate text-[15px] font-semibold">{d.customer.name}</b>
        <span data-pass className="rounded-pill bg-night px-2.5 py-1 text-[12px] leading-none font-semibold text-white shadow-[inset_0_0_0_1px_#0B3328]">
          {d.member}
        </span>
      </div>
      <ul className={cn('mt-3 grid content-start gap-0', compact ? 'min-h-[92px]' : 'min-h-[100px]')}>
        {[ITEM_A, ITEM_B].map((m) =>
          m ? (
            <li key={m.name} data-line className="flex items-center justify-between border-b border-line py-3 text-[15px]">
              <span>{m.name}</span>
              <span className="nums">{rupees(m.price)}</span>
            </li>
          ) : null,
        )}
      </ul>
      {/* The recognition toast has its own slot between the lines and the total, and rises from the
          total row: it never covers a bill line */}
      <div className={cn('relative mt-auto', compact ? 'h-[80px]' : 'h-[90px]')}>
        <RecognisedToast className="absolute inset-x-0 bottom-3" />
      </div>
      <div className="flex items-baseline justify-between pt-3">
        <span className="text-[14px] text-ink-3">{d.total}</span>
        <Count data-total value={TOTAL} prefix="₹" minCh={4} className="font-display text-[28px] leading-none font-semibold tracking-[-0.02em]" />
      </div>
      <span data-charge data-target="charge" className="relative mt-3.5 grid h-[52px] place-items-center overflow-hidden rounded-2xl bg-ink text-[16px] font-semibold text-white">
        <span data-lbl="charge" className="absolute inset-0 grid place-items-center opacity-0">
          <span className="inline-flex items-baseline gap-1">
            {d.charge} <Count data-charge-amt value={TOTAL} prefix="₹" />
          </span>
        </span>
        <span data-lbl="paid" className="absolute inset-0 flex items-center justify-center gap-1.5">
          <Icon icon={Check} size={20} />
          {d.paid}
        </span>
        <span data-lbl="new" className="absolute inset-0 grid place-items-center opacity-0">
          {d.newBill}
        </span>
      </span>
    </div>
  );
}

function RecognisedToast({ className }: { className?: string }) {
  return (
    <Toast
      data-toast
      className={cn('z-30', className)}
      lead={<Avatar initials={d.customer.initials} tone="emerald" className="size-10 text-[13px]" />}
      title={d.toastTitle}
      sub={<span className="font-semibold text-emerald-deep">{d.toastSub}</span>}
    />
  );
}

function Compact() {
  return (
    <>
      <Window title={d.window} aside={<TitleAside />} className="absolute inset-x-0 top-0 bottom-12" bodyClassName="flex flex-col">
        <div className="flex flex-col gap-2 p-4 pb-3">
          <b className="font-display text-[19px] font-semibold tracking-[-0.02em]">{d.menuTitle}</b>
          {d.menu.slice(0, 2).map((m, i) => (
            <div key={m.name} className="flex h-[52px] items-center justify-between rounded-[14px] bg-paper pr-2 pl-3.5">
              <b className={cn('text-[15px] font-semibold', i >= 2 && 'text-ink-2')}>{m.name}</b>
              <span className="flex items-center gap-2.5 text-[14px] text-ink-3 nums">
                {rupees(m.price)}
                <span data-target={`item-${i}`} className="grid size-8 place-items-center rounded-full bg-card text-ink-2 shadow-[0_0_0_1px_var(--color-line)]">
                  <Icon icon={Plus} size={18} className="size-4" />
                </span>
              </span>
            </div>
          ))}
        </div>
        <Bill compact />
      </Window>
      <Cursor />
    </>
  );
}
