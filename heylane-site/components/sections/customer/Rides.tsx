'use client';

import '@/lib/gsap-motion-path';
import { useRef } from 'react';
import { Check } from 'lucide-react';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { MapCredit } from '@/components/ui/MapCredit';
import { Tag } from '@/components/ui/Tag';
import { SYMBOL_PIN } from '@/components/three/symbol-paths';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { customerHome } from '@/content/copy/customer-home';
import { maps } from '@/content/maps';
import { gsap, useGSAP } from '@/lib/gsap';

const { rides } = customerHome;
const map = maps['bhubaneswar-dark'];
const W = map.width;
const H = map.height;
const start = { x: map.anchors.start.x * W, y: map.anchors.start.y * H };
const end = { x: map.anchors.end.x * W, y: map.anchors.end.y * H };
// lucide "navigation-2", centred on 0,0: the vehicle marker turns along the route (autoRotate)
const ARROW = 'M0 -10 L7 9 L0 5 L-7 9 Z';
// The logo's pin, scaled so its tip sits on 0,0
const PIN_SCALE = 0.42;

/**
 * Rides (planned, "Coming soon"). A real dark Bhubaneswar street map; the illustrative route
 * follows real roads (scripts/render-maps.mjs). The route draws, scrubbed, and the vehicle
 * follows it with MotionPathPlugin. Reduced motion: the route is drawn and the vehicle has arrived.
 */
export function Rides() {
  const root = useRef<HTMLElement>(null);
  const reduced = useReducedMotion();

  useGSAP(
    () => {
      const el = root.current;
      if (!el || reduced) return;
      const card = el.querySelector('[data-ride-map]');
      const route = el.querySelector<SVGPathElement>('[data-ride-route]');
      const vehicle = el.querySelector<SVGGElement>('[data-ride-vehicle]');
      if (!card || !route || !vehicle) return;
      const len = route.getTotalLength();
      const st = { trigger: card, start: 'top 75%', end: 'bottom 50%', scrub: true };
      gsap
        .timeline({ scrollTrigger: st })
        .fromTo(route, { strokeDasharray: len, strokeDashoffset: len }, { strokeDashoffset: 0, ease: 'none' }, 0)
        .fromTo(
          vehicle,
          { motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], autoRotate: 90, start: 0, end: 0 } },
          { motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], autoRotate: 90, start: 0, end: 1 }, ease: 'none' },
          0,
        );
    },
    { scope: root, dependencies: [reduced], revertOnUpdate: true },
  );

  return (
    <section ref={root} id="rides" data-header-theme="night" aria-labelledby="rides-h" className="section-pad overflow-hidden bg-night text-white">
      <div className="container-hl grid items-center gap-14 md:grid-cols-[1fr_1.1fr] md:gap-20">
        <div>
          <Tag tone="gold" className="mb-6 px-3.5 py-2 text-sm">
            {rides.tag}
          </Tag>
          <h2 id="rides-h" className="max-w-[12ch] font-display text-h2 font-semibold">
            {rides.title}
          </h2>
          <ul className="mt-10 grid gap-3.5">
            {rides.points.map((p) => (
              <li key={p} className="grid grid-cols-[28px_1fr] gap-3.5 text-white/85">
                <span className="mt-0.5 grid size-7 place-items-center rounded-full bg-white/10 text-gold">
                  <Icon icon={Check} size={18} />
                </span>
                {p}
              </li>
            ))}
          </ul>
        </div>
        <figure>
          <div data-ride-map className="relative overflow-hidden rounded-card-lg bg-night-2" style={{ aspectRatio: `${W} / ${H}` }}>
            <Img src={map.src} alt="" width={W} height={H} className="absolute inset-0 h-full w-full object-cover" />
            <svg viewBox={`0 0 ${W} ${H}`} className="absolute inset-0 h-full w-full" aria-hidden>
              <path data-ride-route d={map.routes.ride} fill="none" stroke="#F5B321" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={start.x} cy={start.y} r={8} fill="#fff" stroke="#0B3328" strokeWidth={3} />
              <g transform={`translate(${end.x} ${end.y}) scale(${PIN_SCALE}) translate(-427 -362)`}>
                <path d={SYMBOL_PIN} fill="#F5B321" fillRule="evenodd" />
              </g>
              {/* Default (no JS, reduced motion): arrived, just short of the pin */}
              <g data-ride-vehicle transform={`translate(${end.x} ${end.y + 22})`}>
                <circle r={15} fill="#fff" />
                <path d={ARROW} fill="#007F5F" transform="scale(0.8)" />
              </g>
            </svg>
            <span className="absolute bottom-4 left-5 text-[13px] text-white/65">{rides.mapLabel}</span>
          </div>
          <figcaption className="mt-3">
            <MapCredit onNight />
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
