'use client';

import { ArrowUp, ChevronLeft, MapPin, Ticket } from 'lucide-react';
import { Phone, StatusBar } from '@/components/phone/Phone';
import { Icon } from '@/components/ui/Icon';
import { Photo } from '@/components/ui/Photo';
import { Tag } from '@/components/ui/Tag';
import { customerHome } from '@/content/copy/customer-home';
import type { CategorySlug } from '@/content/categories';
import { demoPlaces } from '@/content/demo-places';
import { ease } from '@/lib/gsap';
import { Stage, type StageBuild } from '../Stage';
import { enter, moveTo, placeAt, tap, typeText } from '../choreo';
import { Bubble, Thread, Touch } from '../parts';

const base = customerHome.chat.demo;

/**
 * HeyLane Chat for people (docs/08 → Customer homepage, 6): ask a café about a table, the café
 * replies, and a "pass active" line shows in the thread. In-app states only: no notification.
 * ≈12s loop. Poster: the answered thread with the pass line.
 */
export function ChatPhoneDemo({ className, place }: { className?: string; place?: CategorySlug }) {
  const p = place ? demoPlaces[place] : null;
  const d = p
    ? { ...base, place: p.name, placeMeta: p.meta, ask: p.ask, reply: p.reply, pass: p.pass ?? '', input: `Message ${p.name}`, label: `Illustrative HeyLane Chat: a customer messages a ${p.kind}` }
    : base;
  const photo = p ? p.photo : 'cafes';
  const build: StageBuild = ({ tl, q, at }) => {
    const touch = q('[data-touch]')[0] ?? null;
    const [ask, reply, pass] = [q('[data-c="ask"]'), q('[data-c="reply"]'), q('[data-c="pass"]')];
    const typed = q('[data-typed]')[0] ?? null;
    const ph = q('[data-placeholder]');
    const field = at('[data-target="field"]');
    const send = at('[data-target="send"]');

    tl.set([ask, reply, ...pass], { autoAlpha: 0, y: 0 }, 0).set(ph, { autoAlpha: 1 }, 0);
    if (typed) tl.call(() => void (typed.textContent = ''), undefined, 0);
    placeAt(tl, touch, field, 0);
    tap(tl, touch, 0.6);
    tl.set(ph, { autoAlpha: 0 }, 0.9);
    typeText(tl, typed, d.ask, 0.9, 16);
    const end = 0.9 + d.ask.length / 16;
    moveTo(tl, touch, send, end + 0.1, 0.01);
    tap(tl, touch, end + 0.3);
    if (typed) tl.call(() => void (typed.textContent = ''), undefined, end + 0.5);
    tl.set(ph, { autoAlpha: 1 }, end + 0.5);
    enter(tl, ask, end + 0.5, 10);
    enter(tl, reply, end + 1.9, 10);
    if (pass.length) enter(tl, pass, end + 2.7, 8);
    tl.addLabel('poster', end + 3.4);
    tl.to([ask, reply, ...pass], { autoAlpha: 0, duration: 0.4, ease: ease.tab }, end + 7).to({}, { duration: 0.6 }, end + 7.4);
    moveTo(tl, touch, field, end + 7.5, 0.01);
  };

  return (
    <Stage width={390} height={640} label={d.label} build={build} className={className} controlsClassName="right-0 bottom-0">
      <Phone label={d.label} className="absolute inset-0">
        <StatusBar time={d.time} />
        <div className="absolute inset-x-0 top-[54px] flex items-center gap-3 border-b border-[#EEF0EC] px-4 pt-1 pb-3">
          <Icon icon={ChevronLeft} size={20} />
          <span className="relative size-10 overflow-hidden rounded-full">
            <Photo k={photo} sizes="80px" className="absolute inset-0 size-full object-cover" />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-[17px] leading-tight font-semibold tracking-[-0.01em]">{d.place}</b>
            <small className="block text-[13px] text-ink-3">{d.placeMeta}</small>
          </span>
          <Tag tone="line">{d.tag}</Tag>
        </div>

        {/* The thread sits at the composer, with earlier context above the question: a day divider and
            the place card that was shared from Lane Maps (no empty void between the two) */}
        <Thread className="absolute inset-x-4 top-[136px] bottom-[96px] justify-end">
          <span className="mb-1 self-center text-[12px] font-semibold text-ink-3">{d.today}</span>
          <div className="mb-2 w-[236px] self-end overflow-hidden rounded-[18px] bg-card shadow-[0_0_0_1px_var(--color-line)]">
            <span className="relative block h-[104px]">
              <Photo k={photo} sizes="236px" className="absolute inset-0 size-full object-cover" />
            </span>
            <span className="block px-3.5 pt-2.5 pb-3">
              <b className="block text-[15px] leading-tight font-semibold">{d.place}</b>
              <small className="block text-[13px] text-ink-3">{d.placeMeta}</small>
              <span className="mt-1.5 flex items-center gap-1.5 text-[12px] font-semibold text-emerald-deep">
                <Icon icon={MapPin} size={18} className="size-3.5" />
                {d.shared}
              </span>
            </span>
          </div>
          {/* One earlier message, so the thread fills the frame down from the header with no void above it */}
          <Bubble from="them">Hello, how can we help?</Bubble>
          <Bubble from="me" data-c="ask">
            {d.ask}
          </Bubble>
          <Bubble from="them" data-c="reply">
            {d.reply}
          </Bubble>
          {d.pass && (
          <span data-c="pass" className="mt-2 flex items-center gap-2 self-center rounded-pill bg-mint px-3 py-1.5 text-[13px] font-semibold text-emerald-deep">
            <Icon icon={Ticket} size={18} className="size-4" />
            {d.pass}
          </span>
          )}
        </Thread>

        <div className="absolute inset-x-3 bottom-7 flex h-[52px] items-center gap-2 rounded-[26px] bg-[#F2F4F1] pr-1.5 pl-4 text-[15px]">
          <span data-target="field" className="relative h-full min-w-0 flex-1">
            <span data-placeholder className="absolute inset-0 flex items-center text-ink-3">
              {d.input}
            </span>
            <span data-typed className="absolute inset-0 flex items-center truncate" />
          </span>
          <span data-target="send" className="grid size-10 place-items-center rounded-full bg-emerald text-white">
            <Icon icon={ArrowUp} size={20} />
          </span>
        </div>
      </Phone>
      <Touch />
    </Stage>
  );
}
