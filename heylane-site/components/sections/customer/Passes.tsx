'use client';

import { useRef, type ReactNode } from 'react';
import { Check } from 'lucide-react';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { PassCard, type PassVariant } from '@/components/pass/PassCard';
import { Phone, StatusBar } from '@/components/phone/Phone';
import { Stage } from '@/components/demos/Stage';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { customerHome } from '@/content/copy/customer-home';
import { gsap, motion, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/cn';

const { passes, how } = customerHome;
const phone = how.phone;
const { loop } = passes;

/**
 * Design geometry: the ring, its five steps, and the three pass cards on the same orbit.
 * Compact (phone width) is a redesign: a smaller ring, the café pass at the centre, no orbit.
 */
const GEO = { wide: { S: 640, R: 252 }, compact: { S: 358, R: 140 } } as const;
const NODE_ANGLES = loop.steps.map((_, k) => -90 + k * (360 / loop.steps.length));
/** The cards sit in three gaps between the steps and travel along the ring within their gap,
 *  so they never pass under a step label */
const ORBIT = 22;
const CARD_START = [-90 + 36 + 72, -90 + 36 + 216, -90 + 36 + 288].map((a) => a - ORBIT / 2);
const polar = (S: number, R: number, deg: number) => [S / 2 + R * Math.cos((deg * Math.PI) / 180), S / 2 + R * Math.sin((deg * Math.PI) / 180)] as const;

/** Points on the pass, by beat (the sample programme: 1,000 points start the pass) */
const PTS = { start: 800, earned: 1200, after: 200 };
/** The next visit moves the progress bar only (no points figure, so no rate can be inferred) */
const NEXT_BAR = 0.3;

/**
 * "Come back. It adds up" (docs/08 → Hook Model, customer): the return-visit loop.
 * Visit → Points → Pass → Perks → Next visit around a ring, the phone pass at its centre and
 * the three member passes travelling the loop. Scrubbed as the visual crosses the screen (the
 * section's one orchestrated moment). Reduced motion shows the finished loop.
 */
export function Passes() {
  return (
    <section id="passes" aria-labelledby="passes-h" className="section-pad overflow-hidden bg-paper">
      <div className="container-hl grid items-center gap-14 md:grid-cols-[0.9fr_1.1fr] md:gap-16">
        <div>
          <h2 id="passes-h" className="max-w-[14ch] font-display text-h2 font-semibold">
            {passes.title}
          </h2>
          <p className="mt-6 max-w-[42ch] text-lead text-ink-2">{passes.lead}</p>
          <ul className="mt-10">
            {passes.points.map((p) => (
              <li key={p.title} className="grid grid-cols-[28px_1fr] gap-3.5 border-t border-line py-[18px]">
                <span className="mt-0.5 grid size-7 place-items-center rounded-full bg-mint text-emerald">
                  <Icon icon={Check} size={18} />
                </span>
                <span>
                  <b className="block font-semibold">{p.title}</b>
                  <span className="text-ink-2">{p.body}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
        <div data-loop-stage className="mx-auto w-full max-w-[640px]">
          <Stage
            width={GEO.wide.S}
            height={GEO.wide.S}
            compact={{ width: GEO.compact.S, height: GEO.compact.S, below: 520 }}
            label={loop.label}
            build={() => {}}
            playback={false}
          >
            {(compact) => <LoopVisual compact={compact} />}
          </Stage>
        </div>
      </div>
    </section>
  );
}

function LoopVisual({ compact }: { compact: boolean }) {
  const { S, R } = compact ? GEO.compact : GEO.wide;
  const C = S / 2;
  const root = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = root.current;
      if (!el) return;
      const q = (s: string) => gsap.utils.toArray<HTMLElement>(s, el);
      const arc = el.querySelector<SVGCircleElement>('[data-ring-arc]');
      const len = 2 * Math.PI * R;
      const pts = el.querySelector<HTMLElement>('[data-loop-pts]');
      const cards = q('[data-orbit]');
      const orbit = { a: 0 };
      const pt = { v: PTS.start };
      const placeCards = () =>
        cards.forEach((c, i) => {
          const [x, y] = polar(S, R, (CARD_START[i] ?? 0) + orbit.a);
          gsap.set(c, { x, y });
        });
      const writePts = () => pts && (pts.textContent = Math.round(pt.v).toLocaleString('en-IN'));

      const tl = gsap.timeline({ paused: true, defaults: { ease: 'none' } });
      if (arc) tl.fromTo(arc, { strokeDasharray: len, strokeDashoffset: len * 0.96 }, { strokeDashoffset: 0, duration: 5 }, 0);
      if (cards.length) tl.fromTo(orbit, { a: 0 }, { a: ORBIT, duration: 5, onUpdate: placeCards }, 0);
      q('[data-node]').forEach((n, k) =>
        tl.fromTo(n, { backgroundColor: '#FFFFFF', color: '#4A5651' }, { backgroundColor: '#007F5F', color: '#FFFFFF', duration: 0.2 }, k * 1.05),
      );
      // Points build up, you choose to start the pass ("Use 1,000 points"), a perk, the next visit
      tl.fromTo(pt, { v: PTS.start }, { v: PTS.earned, duration: 0.7, onUpdate: writePts }, 1)
        .fromTo(q('[data-l-use]'), { opacity: 0 }, { opacity: 1, duration: 0.25 }, 2)
        .fromTo(pt, { v: PTS.earned }, { v: PTS.after, duration: 0.5, onUpdate: writePts, immediateRender: false }, 2.2)
        .fromTo(q('[data-l-bar]'), { scaleX: PTS.earned / 1200 }, { scaleX: PTS.after / 1200, duration: 0.5 }, 2.2)
        .fromTo(q('[data-l-night]'), { opacity: 0 }, { opacity: 1, duration: 0.4 }, 2.4)
        .fromTo(q('[data-l-stamp]'), { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.3 }, 2.6)
        .fromTo(q('[data-l-perk]'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.4 }, 3.15)
        .fromTo(q('[data-l-bar]'), { scaleX: PTS.after / 1200 }, { scaleX: NEXT_BAR, duration: 0.5, immediateRender: false }, 4.2);

      if (reduced) {
        tl.progress(1);
        return () => tl.kill();
      }
      const trigger = el.closest('[data-loop-stage]') ?? el;
      const driver = gsap.to(tl, { progress: 1, ease: 'none', scrollTrigger: { trigger, start: 'top 75%', end: 'bottom 45%', scrub: motion.scrub } });
      return () => {
        driver.scrollTrigger?.kill();
        driver.kill();
        tl.kill();
      };
    },
    { scope: root, dependencies: [reduced, compact], revertOnUpdate: true },
  );

  return (
    <div ref={root} className="absolute inset-0">
      <svg width={S} height={S} className="absolute inset-0" aria-hidden>
        <circle cx={C} cy={C} r={R} fill="none" stroke="var(--color-line)" strokeWidth={2} />
        <circle data-ring-arc cx={C} cy={C} r={R} fill="none" stroke="var(--color-emerald)" strokeWidth={3} strokeLinecap="round" transform={`rotate(-90 ${C} ${C})`} />
      </svg>

      {/* The three member passes, travelling the loop (enamelled, upright) */}
      {!compact &&
        passes.cards.map((c, i) => {
          const [x, y] = polar(S, R, (CARD_START[i] ?? 0) + ORBIT);
          return (
            <div key={c.name} data-orbit className="absolute top-0 left-0 -mt-[42px] -ml-[68px]" style={{ transform: `translate(${x}px, ${y}px)` }}>
              <PassCard
                variant={c.variant as PassVariant}
                name={c.name}
                kind={passes.sample}
                benefit={c.points}
                className="h-[84px] w-[136px] gap-1 rounded-[14px] p-3 shadow-[0_14px_30px_-12px_rgb(13_23_20/0.35)] [--pass-benefit:13px] [--pass-emboss:16px] [--pass-kind:12px] [--pass-name:13px]"
              />
            </div>
          );
        })}

      {/* The five steps */}
      {loop.steps.map((s, k) => {
        const [x, y] = polar(S, R, NODE_ANGLES[k] ?? 0);
        return (
          <span
            key={s.key}
            data-node
            className={cn(
              'absolute z-10 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-emerald font-semibold whitespace-nowrap text-white shadow-[0_0_0_4px_var(--color-paper),0_0_0_5px_var(--color-line)]',
              compact ? 'px-2.5 py-1.5 text-[13px]' : 'px-3.5 py-2 text-[15px]',
            )}
            style={{ left: x, top: y }}
          >
            {s.name}
          </span>
        );
      })}

      {compact ? (
        <div className="absolute top-1/2 left-1/2 w-[196px] -translate-x-1/2 -translate-y-1/2">
          <CafePass compactCard />
          <div className="mt-2.5 flex items-baseline justify-between px-1">
            <span className="text-[12px] text-ink-3">{phone.pointsLabel}</span>
            <strong data-loop-pts className="font-display text-[24px] leading-none font-semibold tracking-[-0.03em] nums">
              {PTS.after.toLocaleString('en-IN')}
            </strong>
          </div>
        </div>
      ) : (
        // The phone pass at the centre, at half size
        <div className="absolute top-1/2 left-1/2 h-[400px] w-[195px] -translate-x-1/2 -translate-y-1/2">
          <Phone label={loop.label} className="absolute inset-0">
            <StatusBar time={phone.time} />
            <div className="flex h-full flex-col gap-4 px-5 pt-[62px] pb-9">
              <div className="mt-2 flex items-center justify-between">
                <h4 className="text-[28px] leading-tight font-semibold tracking-[-0.025em]">{phone.passesTitle}</h4>
                <Tag tone="line">{passes.sample}</Tag>
              </div>
              <CafePass />
              <div>
                <div className="flex items-baseline justify-between">
                  <span className="text-[14px] text-ink-3">{phone.pointsLabel}</span>
                  <strong data-loop-pts className="font-display text-[40px] leading-none font-semibold tracking-[-0.03em] nums">
                    {PTS.after.toLocaleString('en-IN')}
                  </strong>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#EEF1EC]">
                  <i data-l-bar className="block h-full origin-left rounded-full bg-emerald" style={{ transform: `scaleX(${NEXT_BAR})` }} />
                </div>
              </div>
              <span data-l-perk className="flex items-center gap-2 self-start rounded-pill bg-mint px-3 py-1.5 text-[14px] font-semibold text-emerald-deep">
                <Icon icon={Check} size={18} className="size-4" />
                {phone.passBenefit}
              </span>
              <p className="text-[12px] leading-[1.45] text-ink-3">{how.sampleNote}</p>
              <div className="relative mt-auto grid h-14 place-items-center overflow-hidden rounded-2xl bg-ink font-semibold text-white">
                <span data-l-use className="absolute inset-0 bg-emerald" />
                <span className="relative">{phone.useLabel}</span>
              </div>
            </div>
          </Phone>
        </div>
      )}
    </div>
  );
}

function CafePass({ compactCard }: { compactCard?: boolean }) {
  const benefit: ReactNode = compactCard ? (
    <span className="block max-w-[11ch]">{phone.passBenefit}</span>
  ) : (
    <>
      {phone.passBenefit}
      <br />
      {phone.passMin}
    </>
  );
  return (
    <PassCard
      variant="cafe"
      name={phone.placeName}
      kind={compactCard ? passes.sample : phone.passKind}
      benefit={benefit}
      className={cn(
        compactCard
          ? 'h-[118px] gap-1 rounded-2xl p-3.5 [--pass-benefit:13px] [--pass-emboss:18px] [--pass-kind:12px] [--pass-name:15px]'
          : 'min-h-[210px] rounded-3xl p-[22px] [--pass-benefit:19px] [--pass-name:22px]',
      )}
    >
      <span data-l-night className="absolute inset-0 bg-night" />
      <span
        data-l-stamp
        className={cn('absolute z-10 rounded-pill bg-gold font-bold text-ink', compactCard ? 'right-3 bottom-3 px-2 py-1 text-[12px]' : 'right-[18px] bottom-[18px] px-2.5 py-1.5 text-[12px]')}
      >
        {phone.passActive}
      </span>
    </PassCard>
  );
}
