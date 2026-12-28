'use client';

import { useRef } from 'react';
import { Check, MessageCircle, Receipt, TrendingUp } from 'lucide-react';
import { Avatar } from '@/components/ui/Avatar';
import { Icon } from '@/components/ui/Icon';
import { Tag } from '@/components/ui/Tag';
import { Stage } from '@/components/demos/Stage';
import { Chip, Count } from '@/components/demos/parts';
import { StepDots, StepList, usePinnedSteps } from '@/components/demos/PinnedSteps';
import { businessHome } from '@/content/copy/business-home';
import { ease, gsap, motion } from '@/lib/gsap';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { cn } from '@/lib/cn';

const { loop } = businessHome;

/** Ring geometry per design. Cards sit at the four diagonals, clockwise from the top left. */
const GEO = {
  wide: { w: 640, h: 640, cx: 320, cy: 320, r: 218, card: 236, pos: [[146, 128], [494, 128], [494, 512], [146, 512]] },
  compact: { w: 358, h: 470, cx: 179, cy: 235, r: 124, card: 166, pos: [[90, 74], [268, 74], [268, 396], [90, 396]] },
} as const;

/**
 * "The return-visit loop" (docs/08 → Hook Model, business): message → bill → points and
 * recognition → the next visit shows in the dashboard. Pinned; the ring's progress is scrubbed,
 * and each step lights its card with a time-based beat. Reduced motion: every card lit, the ring
 * full, the steps are buttons.
 */
export function ReturnLoop() {
  const section = useRef<HTMLElement>(null);
  const beat = useRef<gsap.core.Timeline | null>(null);
  const reducedMotion = useReducedMotion();

  const onStep = (i: number, instant: boolean) => {
    const root = section.current;
    if (!root) return;
    const cards = gsap.utils.toArray<HTMLElement>('[data-loop-card]', root);
    // Reduced motion: every card lit (the finished loop); otherwise the active one
    const lit = (j: number) => reducedMotion || j === i;
    cards.forEach((c) => {
      const j = Number(c.dataset.loopCard);
      // Unlit cards dim under a night veil (not opacity, so the ring never shows through)
      gsap.to(c, { y: lit(j) ? -4 : 0, duration: instant ? 0 : motion.beat, ease: ease.travel, overwrite: true });
      gsap.to(c.querySelector('[data-veil]'), { opacity: lit(j) ? 0 : 0.6, duration: instant ? 0 : motion.beat, ease: ease.travel, overwrite: true });
    });
    beat.current?.kill();
    const tl = gsap.timeline({ delay: instant ? 0 : 0.25 });
    const card = cards.filter((c) => Number(c.dataset.loopCard) === i);
    const inCard = (sel: string) => card.flatMap((c) => gsap.utils.toArray<HTMLElement>(sel, c));
    if (i === 0) tl.fromTo(inCard('[data-l-bubble]'), { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: motion.beat, ease: ease.entrance }, 0);
    if (i === 1) tl.fromTo(inCard('[data-l-paid]'), { autoAlpha: 0, scale: 0.8 }, { autoAlpha: 1, scale: 1, duration: motion.beat, ease: ease.entrance }, 0.2);
    if (i === 2) {
      tl.fromTo(inCard('[data-l-pts]'), { autoAlpha: 0, y: 6 }, { autoAlpha: 1, y: 0, duration: motion.beat, ease: ease.entrance }, 0.1);
      // Pass progress, not a points figure: no rupee-to-points rate can be read from the bill
      tl.fromTo(inCard('[data-l-prog]'), { scaleX: 0.55 }, { scaleX: 0.86, duration: 0.8, ease: ease.travel }, 0.2);
    }
    if (i === 3) {
      inCard('[data-count-value]').forEach((v) => {
        const o = { n: loop.nextFrom };
        tl.fromTo(o, { n: loop.nextFrom }, { n: loop.nextTo, duration: 0.7, ease: 'power2.inOut', onUpdate: () => void (v.textContent = String(Math.round(o.n))) }, 0.2);
      });
    }
    if (instant) tl.progress(1);
    beat.current = tl;
  };

  const scrub = (p: number) => {
    const root = section.current;
    if (!root) return;
    root.querySelectorAll<SVGCircleElement>('[data-loop-arc]').forEach((arc) => {
      // Measured once per arc (a geometry read every scrub frame is a layout read in the ticker)
      const len = Number(arc.dataset.len ?? (arc.dataset.len = String(arc.getTotalLength())));
      // Never fully empty: the loop starts at the first card
      const f = 0.08 + p * 0.92;
      arc.style.strokeDasharray = `${len}`;
      arc.style.strokeDashoffset = `${len * (1 - f)}`;
    });
    root.querySelectorAll<HTMLElement>('[data-loop-node]').forEach((n) => n.classList.toggle('is-on', p >= Number(n.dataset.loopNode) / 3 - 0.02));
  };

  const steps = usePinnedSteps({ section, count: loop.steps.length, perStep: 0.6, onStep, scrub, id: 'loop-pin' });
  const { active, goTo } = steps;

  return (
    <section id="loop" ref={section} data-header-theme="night" aria-labelledby="loop-h" className={cn('tour on-night bg-night text-white', steps.reduced ? 'is-static' : 'h-pin')}>
      <div className="tour-grid container-hl">
        <div>
          <h2 id="loop-h" className="font-display text-h2 font-semibold">
            {loop.title}
          </h2>
          <p className="mt-4 text-lead text-white/72 max-md:hidden">{loop.lead}</p>
          <StepList steps={loop.steps} active={active} onSelect={goTo} className="mt-8 max-md:hidden" />
          <div className="mt-3 md:hidden [&_i.bg-ink\/20]:bg-white/25">
            <StepDots count={loop.steps.length} active={active} onSelect={goTo} labels={loop.steps.map((s) => s.name)} />
            <p className="min-h-[48px] text-white/75" aria-live="polite">
              <b className="font-semibold text-white">{loop.steps[active]?.name}.</b> {loop.steps[active]?.line}
            </p>
          </div>
        </div>
        <Stage
          width={GEO.wide.w}
          height={GEO.wide.h}
          compact={{ width: GEO.compact.w, height: GEO.compact.h, below: 600 }}
          fit="contain"
          label={loop.label}
          build={() => {}}
          playback={false}
          className="tour-stage"
        >
          {(compact) => <Ring compact={compact} active={active} />}
        </Stage>
      </div>
    </section>
  );
}

function Ring({ compact, active }: { compact: boolean; active: number }) {
  const g = compact ? GEO.compact : GEO.wide;
  // The arc starts at the first card's diagonal (top left, -135°) and runs clockwise
  const nodes = [-135, -45, 45, 135].map((a) => [g.cx + g.r * Math.cos((a * Math.PI) / 180), g.cy + g.r * Math.sin((a * Math.PI) / 180)] as const);
  const step = loop.steps[active];
  return (
    <div className="absolute inset-0">
      <svg width={g.w} height={g.h} className="absolute inset-0" aria-hidden>
        <circle cx={g.cx} cy={g.cy} r={g.r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth={2} />
        <circle
          data-loop-arc
          cx={g.cx}
          cy={g.cy}
          r={g.r}
          fill="none"
          stroke="#F5B321"
          strokeWidth={3}
          strokeLinecap="round"
          transform={`rotate(-135 ${g.cx} ${g.cy})`}
        />
      </svg>
      {nodes.map(([x, y], i) => (
        <span key={i} data-loop-node={i} className="loop-node absolute size-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ left: x, top: y }} />
      ))}

      <div className="absolute grid place-items-center text-center" style={{ left: g.cx - g.r * 0.62, top: g.cy - g.r * 0.5, width: g.r * 1.24, height: g.r }}>
        <span>
          <span className={cn('block font-display font-semibold text-gold nums', compact ? 'text-[15px]' : 'text-[18px]')}>{String(active + 1).padStart(2, '0')} / 04</span>
          <span className={cn('mt-1 block font-display leading-[1.05] font-semibold tracking-[-0.02em] text-balance', compact ? 'text-[20px]' : 'text-[30px]')}>{step?.name}</span>
        </span>
      </div>

      {g.pos.map(([x, y], i) => (
        <div
          key={i}
          data-loop-card={i}
          className={cn('absolute -translate-x-1/2 -translate-y-1/2 rounded-[18px] bg-card text-ink shadow-float', compact ? 'p-3' : 'p-4')}
          style={{ left: x, top: y, width: g.card }}
        >
          <LoopCard i={i} compact={compact} />
          <span data-veil aria-hidden className="pointer-events-none absolute inset-0 rounded-[18px] bg-night opacity-0" />
        </div>
      ))}
      <span className="absolute top-0 right-0">
        <Tag tone="night">{loop.illustrative}</Tag>
      </span>
    </div>
  );
}

function CardHead({ icon, label, compact }: { icon: typeof Receipt; label: string; compact: boolean }) {
  return (
    <span className={cn('flex items-center gap-1.5 font-semibold text-ink-3', compact ? 'text-[12px]' : 'text-[13px]')}>
      <Icon icon={icon} size={18} className="size-4 text-emerald" />
      {label}
    </span>
  );
}

function LoopCard({ i, compact }: { i: number; compact: boolean }) {
  const t = compact ? 'text-[13px]' : 'text-[15px]';
  if (i === 0)
    return (
      <>
        <CardHead icon={MessageCircle} label={businessHome.chat.tag} compact={compact} />
        <span data-l-bubble className={cn('mt-2.5 flex items-end gap-2', t)}>
          {!compact && <Avatar initials="AR" tone="emerald" className="size-7 text-[11px]" />}
          <span className="rounded-[14px] rounded-bl-[5px] bg-[#EFF1EC] px-3 py-2 leading-snug">{loop.message}</span>
        </span>
      </>
    );
  if (i === 1)
    return (
      <>
        <CardHead icon={Receipt} label={loop.billTitle} compact={compact} />
        <span className="mt-2 flex items-center justify-between gap-2">
          <b className={cn('font-display leading-none font-semibold tracking-[-0.02em] nums', compact ? 'text-[24px]' : 'text-[32px]')}>₹{loop.billTotal}</b>
          <span data-l-paid>
            <Chip tone="mint">
              <Icon icon={Check} size={18} className="size-3.5" />
              {businessHome.hero.demo.paid}
            </Chip>
          </span>
        </span>
      </>
    );
  if (i === 2)
    return (
      <>
        <span className="flex items-center gap-2.5">
          <Avatar initials="AR" tone="emerald" className={cn('text-[12px]', compact ? 'size-8' : 'size-10')} />
          <span className="min-w-0">
            <b className={cn('block leading-tight font-semibold', t)}>{loop.pointsTitle}</b>
            <span data-l-pts className={cn('block leading-tight font-semibold text-emerald-deep', compact ? 'text-[12px]' : 'text-[13px]')}>
              {loop.pointsSub}
            </span>
          </span>
        </span>
        <i className="mt-2.5 block h-1.5 overflow-hidden rounded-full bg-[#E6E9E3]">
          <i data-l-prog className="block h-full w-full origin-left rounded-full bg-emerald" style={{ transform: 'scaleX(0.86)' }} />
        </i>
        <span className={cn('mt-1 block text-ink-3', compact ? 'text-[12px]' : 'text-[13px]')}>{loop.progressLabel}</span>
      </>
    );
  return (
    <>
      <CardHead icon={TrendingUp} label={loop.nextTitle} compact={compact} />
      <Count value={loop.nextTo} minCh={2} className={cn('mt-1.5 font-display leading-none font-semibold tracking-[-0.03em]', compact ? 'text-[28px]' : 'text-[40px]')} />
    </>
  );
}
