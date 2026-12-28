'use client';

import { useLayoutEffect, useRef } from 'react';
import { BedDouble, ChevronLeft, Scissors, Search } from 'lucide-react';
import { Icon } from '@/components/ui/Icon';
import { AvatarStack } from '@/components/ui/Avatar';
import { Img } from '@/components/ui/Img';
import { PassCard } from '@/components/pass/PassCard';
import { SYMBOL_PIN } from '@/components/three/symbol-paths';
import { customerHome, samplePeople } from '@/content/copy/customer-home';
import { maps } from '@/content/maps';
import { Photo } from '@/components/ui/Photo';
import type { PhotoKey } from '@/content/images';
import { ScrollTrigger } from '@/lib/gsap';
import { cn } from '@/lib/cn';
import { SCREEN_W } from './Phone';

const phone = customerHome.how.phone;
const map = maps['patia-light'];

/** Map area inside the screen: below status bar (54), search (56) and chips (58) */
export const MAP_TOP = 168;
export const MAP_H = map.height; // 604
/** The café marker in screen coordinates: where the 3D pin lands */
export const CAFE_POINT = { x: map.anchors.cafe.x * SCREEN_W, y: MAP_TOP + map.anchors.cafe.y * MAP_H };
/** Width of the gold map pin, design px */
export const MAP_PIN_W = 34;

const people = (ids: readonly string[]) => ids.map((id) => samplePeople[id as keyof typeof samplePeople]);

/** The logo's own pin, used flat as the map marker (same path, never redrawn) */
export function MapPinGlyph({ width = MAP_PIN_W, className }: { width?: number; className?: string }) {
  return (
    <svg viewBox="397 277 60 85" width={width} height={(width * 85) / 60} className={className} aria-hidden>
      <path d={SYMBOL_PIN} fill="#F5B321" fillRule="evenodd" />
    </svg>
  );
}

function MapLabelPin({ x, y, label, icon, tone }: { x: number; y: number; label: string; icon: typeof Scissors; tone: string }) {
  return (
    <div data-map-avoid className="absolute flex -translate-x-1/2 -translate-y-full flex-col items-center" style={{ left: `${x * 100}%`, top: `${y * 100}%` }}>
      <b className="flex items-center gap-1.5 rounded-pill bg-white py-1.5 pr-2.5 pl-1.5 text-[12px] font-semibold whitespace-nowrap shadow-[0_4px_14px_rgb(13_23_20/0.14)]">
        <i className={cn('grid size-[22px] place-items-center rounded-full text-white', tone)}>
          <Icon icon={icon} size={18} className="size-3" />
        </i>
        {label}
      </b>
      <span className="h-2.5 w-0.5 bg-white" />
    </div>
  );
}

/** Screen 1: Lane Maps on a real Patia street map */
export function MapScreen() {
  const [first, second] = phone.places;
  return (
    <>
      <div className="absolute inset-x-5 top-[62px] flex h-12 items-center gap-2.5 rounded-2xl bg-[#F2F4F1] px-4 text-[15px] text-ink-3">
        <Icon icon={Search} size={18} />
        {phone.search}
      </div>
      {/* The row scrolls in the real app: its right edge fades over 24px instead of cutting a chip mid-word */}
      <div className="absolute inset-x-0 top-[110px] flex h-[58px] items-center gap-2 overflow-hidden px-5 [mask-image:linear-gradient(to_right,#000_calc(100%-24px),transparent)]">
        {phone.chips.map((c, i) => (
          <span key={c} className={cn('shrink-0 rounded-pill px-3.5 py-2 text-[13px] font-medium', i === 0 ? 'bg-ink text-white' : 'bg-[#F2F4F1]')}>
            {c}
          </span>
        ))}
      </div>
      <div className="absolute inset-x-0 overflow-hidden bg-[#E8EDE6]" style={{ top: MAP_TOP, height: MAP_H }}>
        <Img src={map.src} alt="" width={map.width} height={map.height} className="absolute inset-0 h-full w-full object-cover" />
        <svg viewBox={`0 0 ${map.width} ${map.height}`} className="absolute inset-0 h-full w-full" aria-hidden>
          <path d={map.routes.walk} fill="none" stroke="#007F5F" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="0.1 10" />
        </svg>
        <MapLabelPin x={map.anchors.salon.x} y={map.anchors.salon.y} label={phone.mapPins.salon} icon={Scissors} tone="bg-ink" />
        <MapLabelPin x={map.anchors.stay.x} y={map.anchors.stay.y} label={phone.mapPins.stay} icon={BedDouble} tone="bg-gold-deep" />
        <span
          className="absolute size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gold shadow-[0_0_0_4px_#fff,0_0_0_14px_rgb(245_179_33/0.2)]"
          style={{ left: `${map.anchors.me.x * 100}%`, top: `${map.anchors.me.y * 100}%` }}
        />
        <div className="absolute inset-x-0 bottom-0 rounded-t-[28px] bg-white px-5 pt-2.5 pb-7 shadow-[0_-10px_30px_rgb(13_23_20/0.08)]">
          <div className="mx-auto mb-3.5 h-[5px] w-10 rounded-full bg-[#DADFD9]" />
          <h4 className="mb-2.5 text-[17px] font-semibold tracking-[-0.01em]">{phone.listTitle}</h4>
          {[first, second].map((p) =>
            p ? (
              <div key={p.name} className="grid grid-cols-[56px_1fr_auto] items-center gap-3 border-t border-[#EEF0EC] py-2.5">
                <Photo k={p.photo as PhotoKey} sizes="112px" className="size-14 rounded-[14px] object-cover" />
                <div>
                  <b className="block text-[15px] font-semibold">{p.name}</b>
                  <small className="block text-[13px] text-ink-3">{p.meta}</small>
                </div>
                <em className="flex items-center gap-1 text-[12px] font-semibold text-emerald-deep not-italic">
                  {p.avatars.length > 0 && <AvatarStack people={people(p.avatars)} size="size-5 text-[8px]" ring="ring-white" overlap="-ml-1.5" />}
                  {p.friends}
                </em>
              </div>
            ) : null,
          )}
        </div>
      </div>
    </>
  );
}

/** Label: max width and the gap it keeps from the screen edges, design px (phase-1 review) */
const LABEL_MAX_W = 150;
const LABEL_EDGE = 8;
const LABEL_GAP = 2;
/** The walking route as points in screen design px, sampled every 4px (it is a polyline: M/L only) */
const ROUTE_POINTS = (() => {
  const pts = [...map.routes.walk.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => ({ x: +m[1]!, y: +m[2]! + MAP_TOP }));
  const out: { x: number; y: number }[] = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1]!;
    const b = pts[i]!;
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / 4));
    for (let j = 0; j <= n; j++) out.push({ x: a.x + ((b.x - a.x) * j) / n, y: a.y + ((b.y - a.y) * j) / n });
  }
  return out;
})();

type Box = { x: number; y: number; w: number; h: number };
const overlap = (a: Box, b: Box) =>
  Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));

/**
 * The café marker and its label. Lives outside the animated screens so the 3D pin's
 * anchor never moves with screen transitions. With 3D active the 2D pin hides until the
 * 3D pin exits (home.css → .map-pin).
 *
 * Label placement is measured on refresh (phase-1 review): it goes on whichever side has room,
 * preferring left when the anchor is in the right 45% of the map. "Room" means inside the screen
 * with 8px to spare, wrapping at 150px at most, and clear of the other map labels and the walking
 * route. Phone content never reflows (it only scales), so offset sizes are design px.
 */
export function CafeMarker() {
  const label = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = label.current;
    const screen = el?.closest<HTMLElement>('.phone-screen');
    if (!el || !screen) return;
    const place = () => {
      const sr = screen.getBoundingClientRect();
      const k = sr.width / SCREEN_W || 1;
      const avoid: Box[] = Array.from(screen.querySelectorAll<HTMLElement>('[data-map-avoid]'), (n) => {
        const r = n.getBoundingClientRect();
        return { x: (r.left - sr.left) / k - 4, y: (r.top - sr.top) / k - 4, w: r.width / k + 8, h: r.height / k + 8 };
      });
      const markerLeft = CAFE_POINT.x - MAP_PIN_W / 2;
      const markerTop = CAFE_POINT.y - MAP_PIN_W / 2;
      const room = { left: markerLeft - LABEL_GAP - LABEL_EDGE, right: SCREEN_W - LABEL_EDGE - (markerLeft + MAP_PIN_W + LABEL_GAP) };
      const sides = map.anchors.cafe.x > 0.55 ? (['left', 'right'] as const) : (['right', 'left'] as const);
      let best: { score: number; x: number; y: number; maxW: number; side: 'left' | 'right' } | null = null;
      for (const side of sides) {
        const maxW = Math.max(80, Math.min(LABEL_MAX_W, room[side]));
        el.style.maxWidth = `${maxW}px`;
        const w = el.offsetWidth;
        const h = el.offsetHeight;
        const x = side === 'left' ? -LABEL_GAP - w : MAP_PIN_W + LABEL_GAP;
        // Above the pin's head (the default), or beside its tip
        for (const y of [-h, MAP_PIN_W / 2 - h / 2]) {
          const box = { x: markerLeft + x, y: markerTop + y, w, h };
          const outside = Math.max(0, LABEL_EDGE - box.x) + Math.max(0, box.x + w - (SCREEN_W - LABEL_EDGE));
          const hits = avoid.reduce((sum, a) => sum + overlap(box, a), 0);
          const route = ROUTE_POINTS.filter((p) => p.x > box.x - 3 && p.x < box.x + w + 3 && p.y > box.y - 3 && p.y < box.y + h + 3).length;
          // Lines of wrapping cost a little; overlaps and leaving the screen cost a lot
          const score = outside * 1000 + hits + route * 60 + h;
          if (!best || score < best.score) best = { score, x, y, maxW, side };
        }
      }
      if (!best) return;
      el.style.maxWidth = `${best.maxW}px`;
      const w = el.offsetWidth;
      const left = Math.min(SCREEN_W - LABEL_EDGE - w, Math.max(LABEL_EDGE, markerLeft + best.x)) - markerLeft;
      el.style.left = `${left}px`;
      el.style.top = `${best.y}px`;
      el.style.bottom = 'auto';
      el.style.transformOrigin = best.side === 'left' ? 'right bottom' : 'left bottom';
    };
    place();
    void document.fonts?.ready.then(place);
    ScrollTrigger.addEventListener('refresh', place);
    return () => ScrollTrigger.removeEventListener('refresh', place);
  }, []);

  return (
    <div
      data-anchor="map-cafe"
      className="map-pin absolute z-10 -translate-x-1/2 -translate-y-1/2"
      style={{ left: CAFE_POINT.x, top: CAFE_POINT.y, width: MAP_PIN_W, height: MAP_PIN_W }}
    >
      <span className="map-pin-shadow absolute top-1/2 left-1/2 -mt-[3px] -ml-[11px] h-[7px] w-[22px] rounded-[50%] bg-[rgb(13_23_20/0.28)] blur-[2px]" />
      <span className="map-pin-2d absolute bottom-1/2 left-1/2 -translate-x-1/2">
        <MapPinGlyph />
      </span>
      <span
        ref={label}
        className="map-pin-label absolute bottom-[34px] left-[calc(100%+2px)] w-max [text-wrap:balance] rounded-xl bg-white px-2.5 py-1.5 text-[12px] leading-tight font-semibold shadow-[0_6px_16px_rgb(13_23_20/0.14)]"
        style={{ maxWidth: LABEL_MAX_W }}
      >
        {phone.pinLabel}
        <small className="block text-[12px] font-medium text-emerald-deep">{phone.pinSub}</small>
      </span>
    </div>
  );
}

/** Screen 2: the place, with Lane Vibes from your contacts */
export function PlaceScreen() {
  return (
    <>
      <div className="relative h-[300px]">
        <Photo k="cafes" sizes="(min-width: 960px) 362px, 60vw" className="h-full w-full object-cover" />
        <span className="absolute top-[60px] left-4 grid size-10 place-items-center rounded-full bg-white/90">
          <Icon icon={ChevronLeft} size={20} />
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-3.5 px-5 pt-[18px]">
        <div>
          <h4 className="text-[26px] leading-tight font-semibold tracking-[-0.025em]">{phone.placeName}</h4>
          <p className="mt-0.5 text-[14px] text-ink-3">{phone.placeMeta}</p>
        </div>
        <div className="rounded-[20px] bg-[#F4F6F2] p-3.5">
          <div className="flex items-center gap-2.5 text-[14px] font-semibold">
            <AvatarStack people={people(['AR', 'KS', 'PM'])} size="size-7 text-[10px]" ring="ring-[#F4F6F2]" overlap="-ml-2" />
            {phone.placeFriends}
          </div>
          <q className="mt-2.5 block text-[15px] leading-snug [quotes:none]">{phone.quote}</q>
          <small className="mt-1.5 block text-[12px] text-ink-3">{phone.quoteBy}</small>
        </div>
        <div className="mt-auto grid grid-cols-2 gap-2.5 pb-7">
          <span data-tap="message" className="grid h-[52px] place-items-center rounded-2xl bg-ink text-[15px] font-semibold text-white">{phone.actions[0]}</span>
          <span className="grid h-[52px] place-items-center rounded-2xl bg-[#F2F4F1] text-[15px] font-semibold">{phone.actions[1]}</span>
        </div>
      </div>
    </>
  );
}

/** Screen 3: the pass. Activation is animated by the product section (data-pass-* hooks). */
export function PassScreen({ activated = false }: { activated?: boolean }) {
  const pts = activated ? phone.pointsAfter : phone.pointsBefore;
  return (
    <div className="flex h-full flex-col gap-4 px-5 pt-[62px] pb-7">
      <h4 className="mt-2 text-[28px] leading-tight font-semibold tracking-[-0.025em]">{phone.passesTitle}</h4>
      <PassCard
        variant="cafe"
        name={phone.placeName}
        kind={phone.passKind}
        className="min-h-[210px] rounded-3xl p-[22px] [--pass-name:22px] [--pass-benefit:19px]"
        benefit={
          <>
            {phone.passBenefit}
            <br />
            {phone.passMin}
          </>
        }
      >
        <span data-pass-night className="absolute inset-0 bg-night" style={{ opacity: activated ? 1 : 0 }} />
        <span
          data-pass-stamp
          className="absolute right-[18px] bottom-[18px] z-10 rounded-pill bg-gold px-2.5 py-1.5 text-[12px] font-bold text-ink"
          style={{ opacity: activated ? 1 : 0, transform: activated ? 'none' : 'scale(0.6)' }}
        >
          {phone.passActive}
        </span>
      </PassCard>
      <div>
        <div className="flex items-baseline justify-between">
          <span className="text-[14px] text-ink-3">{phone.pointsLabel}</span>
          <strong data-pass-points className="font-display text-[40px] leading-none font-semibold tracking-[-0.03em] nums">
            {pts.toLocaleString('en-IN')}
          </strong>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF1EC]">
          <i
            data-pass-bar
            className="block h-full origin-left rounded-full bg-emerald"
            style={{ transform: `scaleX(${pts / phone.pointsBefore})` }}
          />
        </div>
      </div>
      <p className="text-[12px] leading-[1.45] text-ink-3">{customerHome.how.sampleNote}</p>
      <div data-tap="use" className="relative mt-auto grid h-14 place-items-center overflow-hidden rounded-2xl bg-ink font-semibold text-white">
        <span data-pass-use className="absolute inset-0 bg-emerald" style={{ opacity: activated ? 1 : 0 }} />
        <span className="relative">{phone.useLabel}</span>
      </div>
    </div>
  );
}
