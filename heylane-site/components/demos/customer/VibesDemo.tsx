'use client';

import { ChevronLeft, Users } from 'lucide-react';
import { Phone, StatusBar } from '@/components/phone/Phone';
import { Avatar, AvatarStack } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { customerHome, samplePeople } from '@/content/copy/customer-home';
import type { CategorySlug } from '@/content/categories';
import { demoPlaces } from '@/content/demo-places';
import { Stage, type StageBuild } from '../Stage';
import { moveTo, placeAt, tap } from '../choreo';
import { Touch } from '../parts';

const base = customerHome.vibes.demo;
const tone = (initials: string) => samplePeople[initials as keyof typeof samplePeople]?.tone ?? 'emerald';

/**
 * Lane Vibes on a phone (docs/08 → Customer homepage, 5): "Your circle" first, then a tap on
 * "Community" shows that every community vibe is still there, and a tap brings you back.
 * ≈9s loop, pausable. Poster: Your circle.
 */
export function VibesDemo({ className, place }: { className?: string; place?: CategorySlug }) {
  const p = place ? demoPlaces[place] : null;
  const d = p
    ? {
        ...base,
        place: p.name,
        placeMeta: p.meta,
        circle: base.circle.map((c, i) => ({ ...c, text: p.circle[i] })),
        community: base.community.map((c, i) => ({ ...c, text: p.community[i] })),
      }
    : base;
  const build: StageBuild = ({ tl, q, at }) => {
    const touch = q('[data-touch]')[0] ?? null;
    const pill = q('[data-seg-pill]');
    const segA = q('[data-seg="0"]');
    const segB = q('[data-seg="1"]');
    const panelA = q('[data-panel="0"]');
    const panelB = q('[data-panel="1"]');
    const tabA = at('[data-seg="0"]');
    const tabB = at('[data-seg="1"]');
    const shift = tabB.x - tabA.x;

    tl.set(pill, { x: 0 }, 0).set(panelA, { autoAlpha: 1, x: 0 }, 0).set(panelB, { autoAlpha: 0, x: 24 }, 0);
    tl.set(segA, { color: '#0D1714' }, 0).set(segB, { color: '#5E6964' }, 0);
    placeAt(tl, touch, tabB, 0);
    tl.addLabel('poster', 0.4);

    const swap = (to: 0 | 1, at: number) => {
      tap(tl, touch, at);
      tl.to(pill, { x: to ? shift : 0, duration: 0.3, ease: 'power2.inOut' }, at + 0.15)
        .to(to ? segB : segA, { color: '#0D1714', duration: 0.3 }, at + 0.15)
        .to(to ? segA : segB, { color: '#5E6964', duration: 0.3 }, at + 0.15)
        .to(to ? panelA : panelB, { autoAlpha: 0, x: to ? -24 : 24, duration: 0.35, ease: 'power2.inOut' }, at + 0.15)
        .fromTo(to ? panelB : panelA, { autoAlpha: 0, x: to ? 24 : -24 }, { autoAlpha: 1, x: 0, duration: 0.45, ease: 'expo.out', immediateRender: false }, at + 0.3);
    };
    swap(1, 3.2);
    placeAt(tl, touch, tabB, 3);
    moveTo(tl, touch, tabA, 6.4, 0.01);
    swap(0, 7);
    tl.to({}, { duration: 2.2 }, 7.6);
  };

  return (
    <Stage width={390} height={800} label={d.label} build={build} className={className} controlsClassName="right-0 bottom-0">
      <Phone label={d.label} className="absolute inset-0">
        <StatusBar time={d.time} />
        <div className="absolute inset-x-0 top-[58px] flex items-center gap-3 px-4">
          <span className="grid size-10 place-items-center rounded-full bg-[#F2F4F1]">
            <Icon icon={ChevronLeft} size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <b className="block text-[19px] leading-tight font-semibold tracking-[-0.02em]">{d.place}</b>
            <small className="block text-[13px] text-ink-3">{d.placeMeta}</small>
          </span>
          <Tag tone="line">{d.tag}</Tag>
        </div>

        <div className="absolute inset-x-4 top-[124px] grid h-11 grid-cols-2 rounded-[14px] bg-[#F2F4F1] p-1 text-[15px] font-semibold">
          <span data-seg-pill className="absolute top-1 left-1 h-9 w-[calc(50%-4px)] rounded-[10px] bg-card shadow-[0_1px_3px_rgb(13_23_20/0.12)]" />
          {d.tabs.map((t, i) => (
            <span key={t} data-seg={i} className="relative z-10 grid place-items-center" style={{ color: i === 0 ? '#0D1714' : '#5E6964' }}>
              {t}
            </span>
          ))}
        </div>

        <div className="absolute inset-x-4 top-[184px] bottom-[96px]">
          <div data-panel="0" className="absolute inset-0 flex flex-col gap-2.5">
            <p className="flex items-center gap-2.5 py-1 text-[14px] font-semibold text-emerald-deep">
              <AvatarStack people={d.circle.map((c) => ({ initials: c.initials, tone: tone(c.initials) }))} size="size-7 text-[10px]" ring="ring-white" overlap="-ml-2" />
              {d.circleNote}
            </p>
            {d.circle.map((c) => (
              <div key={c.name} className="rounded-[18px] bg-[#F4F6F2] p-3.5">
                <div className="flex items-center gap-2">
                  <Avatar initials={c.initials} tone={tone(c.initials)} className="size-7 text-[10px]" />
                  <b className="text-[14px] font-semibold">{c.name}</b>
                  <small className="text-[12px] text-ink-3">· {d.contactWord}</small>
                </div>
                <p className="mt-2 text-[15px] leading-snug">{c.text}</p>
              </div>
            ))}
          </div>
          <div data-panel="1" className="absolute inset-0 flex flex-col gap-2.5" style={{ opacity: 0, visibility: 'hidden' }}>
            <p className="flex items-center gap-2 py-1 text-[14px] font-semibold text-ink-2">
              <span className="grid size-7 place-items-center rounded-full bg-[#F2F4F1]">
                <Icon icon={Users} size={18} className="size-4" />
              </span>
              {d.communityNote}
            </p>
            {d.community.map((c) => (
              <div key={c.text} className="rounded-[18px] bg-[#F4F6F2] p-3.5">
                <small className="text-[12px] font-semibold text-ink-3">{d.communityBy}</small>
                <p className="mt-1 text-[15px] leading-snug">{c.text}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="absolute inset-x-4 bottom-7 grid grid-cols-2 gap-2.5">
          <span className="grid h-[52px] place-items-center rounded-2xl bg-ink text-[15px] font-semibold text-white">{customerHome.how.phone.actions[0]}</span>
          <span className="grid h-[52px] place-items-center rounded-2xl bg-[#F2F4F1] text-[15px] font-semibold">{customerHome.how.phone.actions[1]}</span>
        </div>
      </Phone>
      {/* Outside the phone so it shares the stage's coordinates (the screen sits inside a bezel) */}
      <Touch />
    </Stage>
  );
}
