'use client';

import { BillingDemo } from '@/components/demos/business/BillingDemo';
import { ChatDemo } from '@/components/demos/business/ChatDemo';
import { IndustryCard } from '@/components/demos/business/IndustryCard';
import { ChatPhoneDemo } from '@/components/demos/customer/ChatPhoneDemo';
import { VibesDemo } from '@/components/demos/customer/VibesDemo';
import { Stage, type StageBuild } from '@/components/demos/Stage';
import { count, moveTo, placeAt, press, tap } from '@/components/demos/choreo';
import { Bar, Bubble, Chip, Count, Cursor, Row, Thread, Toast, Touch, Window } from '@/components/demos/parts';
import { Avatar } from '@/components/ui/Avatar';
import { Tag } from '@/components/ui/Tag';

/** The parts on one stage: the pointer presses a button and a count rolls; a tap opens a ring */
const partsBuild: StageBuild = ({ tl, q, at }) => {
  const cursor = q('[data-cursor]')[0] ?? null;
  const touch = q('[data-touch]')[0] ?? null;
  const btn = at('[data-target="btn"]');
  placeAt(tl, cursor, { ...btn, x: btn.x - 140, y: btn.y + 60 }, 0);
  placeAt(tl, touch, at('[data-target="tap"]'), 0);
  moveTo(tl, cursor, btn, 0.3, 0.7);
  press(tl, cursor, 1.05);
  count(tl, q('[data-k]')[0] ?? null, 12, 13, 1.1);
  tl.addLabel('poster', 2);
  tap(tl, touch, 2.4);
  moveTo(tl, cursor, { ...btn, x: btn.x - 140, y: btn.y + 60 }, 3.4, 0.7);
  count(tl, q('[data-k]')[0] ?? null, 13, 12, 3.6);
  tl.to({}, { duration: 0.6 }, 4.1);
};

function Label({ children }: { children: string }) {
  return <p className="mb-3 text-[13px] font-semibold text-ink-3">{children}</p>;
}

/** /dev/kit → Demos: every part in components/demos/, and each product demo as it ships */
export function DemoKit() {
  return (
    <div className="grid gap-14">
      <div>
        <Label>Stage · Window · Row · Bar · Count · Chip · Toast · Thread and Bubble · Cursor · Touch</Label>
        <Stage width={900} height={380} compact={{ width: 358, height: 560, below: 600 }} label="Demo parts" build={partsBuild} className="max-w-[900px]">
          {(compact) => (
            <>
              <Window
                title="Window"
                aside={<Tag tone="line">Illustrative</Tag>}
                className="absolute inset-0"
                bodyClassName={compact ? 'flex flex-col gap-4 p-4' : 'grid grid-cols-3 gap-5 p-5'}
              >
                <div className="grid content-start gap-3">
                  <Row lead={<Avatar initials="AR" className="size-9 text-[12px]" />} title="Ananya R." sub="Row with a trailing count" trail={<Chip>5 visits</Chip>} />
                  <Row lead={<i className="block size-9 rounded-full bg-[#E8EBE6]" />} title={<Bar w="70%" />} trail={<Bar w={40} />} />
                  <div className="flex items-baseline gap-2">
                    <Count data-k value={13} minCh={2} className="font-display text-[40px] leading-none font-semibold" />
                    <span className="text-ink-2">Count rolls</span>
                  </div>
                  <span data-target="btn" className="grid h-11 w-40 place-items-center rounded-xl bg-emerald text-[15px] font-semibold text-white">
                    Button
                  </span>
                </div>
                <Thread>
                  <Bubble from="them">A bubble from them</Bubble>
                  <Bubble from="me">And one from me</Bubble>
                  <div className="flex gap-1.5">
                    <Chip>Mint</Chip>
                    <Chip tone="night">Night</Chip>
                    <Chip tone="gold">Gold</Chip>
                    <Chip tone="line">Line</Chip>
                  </div>
                </Thread>
                <div className="grid content-start gap-3">
                  <Toast lead={<Avatar initials="AR" className="size-10 text-[13px]" />} title="Toast title" sub="A line under it" />
                  <span data-target="tap" className="grid h-20 place-items-center rounded-2xl bg-night text-[14px] text-white/70">
                    Touch target
                  </span>
                </div>
              </Window>
              <Cursor />
              <Touch />
            </>
          )}
        </Stage>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr]">
        <div>
          <Label>BillingDemo (business hero)</Label>
          <BillingDemo />
        </div>
        <div>
          <Label>IndustryCard (each industry tab)</Label>
          <div className="grid gap-4 sm:grid-cols-2">
            <IndustryCard slug="accommodation" />
            <IndustryCard slug="grocery-kirana" />
          </div>
        </div>
      </div>

      <div>
        <Label>ChatDemo (business HeyLane Chat)</Label>
        <ChatDemo className="max-w-[860px]" />
      </div>

      <div className="flex flex-wrap gap-10">
        <div>
          <Label>VibesDemo</Label>
          <VibesDemo className="h-[600px] w-auto" />
        </div>
        <div>
          <Label>ChatPhoneDemo</Label>
          <ChatPhoneDemo className="h-[600px] w-auto" />
        </div>
      </div>
      <p className="max-w-[70ch] text-ink-2">
        Pinned tours (the business product tour and return-visit loop, the customer product phone) and the customer loop are scroll-driven and live in their
        sections. At most two looping demos run at once (components/demos/scheduler.ts); this page shows that cap in action.
      </p>
    </div>
  );
}
