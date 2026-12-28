'use client';

import '@/lib/gsap-land';
import { useRef, useState } from 'react';
import { Phone, SCREEN_W, StatusBar } from '@/components/phone/Phone';
import { CafeMarker, MapScreen, PassScreen, PlaceScreen } from '@/components/phone/screens';
import { MapCredit } from '@/components/ui/MapCredit';
import { useReducedMotion } from '@/components/motion/MotionProvider';
import { flight } from '@/components/three/flight';
import { frameControl } from '@/components/three/scene-store';
import { customerHome } from '@/content/copy/customer-home';
import { Touch } from '@/components/demos/parts';
import { tap as tapTl } from '@/components/demos/choreo';
import { ease, gsap, motion, ScrollTrigger, useGSAP } from '@/lib/gsap';
import { cn } from '@/lib/cn';

const { how } = customerHome;
const request = () => frameControl.request();

/**
 * "One app for every place you love" (docs/04-MOTION.md → Pinned product section, Pin flight).
 * - Pinned for 3 × 100vh; the three steps are labels in one timeline, with label snapping.
 * - Screen changes are time-based (0.45s), triggered by the label the scroll settles on.
 * - Owns the pin flight: the scrubbed flight from the hero, the time-based landing when this
 *   section pins, and the pin's exit when the phone leaves the map screen.
 * Reduced motion: no pinning, no flight. The pin is already on the map; steps are buttons.
 */
export function HowItWorks() {
  const reduced = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const [staticStep, setStaticStep] = useState(0);

  useGSAP(
    () => {
      const root = section.current;
      if (!root) return;
      const q = gsap.utils.selector(root);
      const screens = q('[data-screen]') as HTMLElement[];
      const steps = q('[data-step]') as HTMLElement[];
      const marker = root.querySelector<HTMLElement>('[data-anchor="map-cafe"]');
      const night = q('[data-pass-night]');
      const stamp = q('[data-pass-stamp]');
      const bar = q('[data-pass-bar]');
      const use = q('[data-pass-use]');
      const ptsEl = root.querySelector<HTMLElement>('[data-pass-points]');
      const { pointsBefore, pointsAfter } = how.phone;

      // Step 3: the pass activation (points 1,200 → 200, card turns night green, "Active" stamp)
      const counter = { v: pointsBefore };
      const writePts = () => ptsEl && (ptsEl.textContent = Math.round(counter.v).toLocaleString('en-IN'));
      const pass = gsap
        .timeline({ paused: true })
        .to(use, { opacity: 1, duration: 0.25, ease: 'power2.inOut' }, 0)
        .to(counter, { v: pointsAfter, duration: 0.9, ease: 'power2.inOut', onUpdate: writePts }, 0.1)
        .to(bar, { scaleX: pointsAfter / pointsBefore, duration: 0.9, ease: 'power2.inOut' }, 0.1)
        .to(night, { opacity: 1, duration: 0.5, ease: 'power2.inOut' }, 0.55)
        .fromTo(stamp, { opacity: 0, scale: 0.6 }, { opacity: 1, scale: 1, duration: 0.5, ease: 'land' }, 0.9);

      let current = 0;
      let passCall: gsap.core.Tween | null = null;

      // Touch indicator (docs/08 → Customer homepage, 3): every action is a visible tap.
      // It lives in the phone screen, so positions are screen design px.
      const touch = root.querySelector<HTMLElement>('[data-touch]');
      const screenEl = root.querySelector<HTMLElement>('.phone-screen');
      let taps: gsap.core.Timeline | null = null;
      const tapAt = (tl: gsap.core.Timeline, target: Element | null, at: number) => {
        if (!touch || !screenEl || !target) return;
        tl.call(
          () => {
            const sr = screenEl.getBoundingClientRect();
            const k = sr.width / SCREEN_W || 1;
            const r = target.getBoundingClientRect();
            gsap.set(touch, { x: (r.left - sr.left + r.width / 2) / k, y: (r.top - sr.top + r.height / 2) / k });
          },
          undefined,
          at,
        );
        tapTl(tl, touch, at);
        // The café marker is the 3D pin's anchor: it never moves, so only buttons press
        if (target !== marker) tl.fromTo(target, { scale: 1 }, { scale: 0.96, duration: motion.cursorDown + 0.03, yoyo: true, repeat: 1, ease: ease.travel, immediateRender: false }, at + 0.1);
      };

      /** Show step i. `instant` for reduced motion and refresh. */
      const go = (i: number, instant = false) => {
        if (i === current && !instant) return;
        const d = instant ? 0 : motion.beat;
        taps?.kill();
        if (touch) gsap.set(touch, { opacity: 0 });
        // Forward from the map: tap the café pin first, then the place opens
        const lead = !instant && !reduced && i === 1 && current === 0 ? 0.3 : 0;
        if (!instant && !reduced) {
          taps = gsap.timeline();
          if (lead) tapAt(taps, marker, 0);
          if (i === 1) tapAt(taps, root.querySelector('[data-tap="message"]'), lead + d + 0.9);
          if (i === 2) tapAt(taps, root.querySelector('[data-tap="use"]'), d + 0.05);
        }
        screens.forEach((s, j) => {
          if (j === i) gsap.fromTo(s, { y: instant ? 0 : 24, autoAlpha: instant ? 1 : 0 }, { y: 0, autoAlpha: 1, duration: d, delay: lead, ease: 'power2.inOut', overwrite: true });
          else if (j === current && !instant) gsap.to(s, { y: -24, autoAlpha: 0, duration: d, delay: lead, ease: 'power2.inOut', overwrite: true });
          else gsap.set(s, { autoAlpha: 0, y: 0, overwrite: true });
        });
        // The café marker belongs to the map screen; it fades with it but never moves (it is the 3D anchor)
        if (marker) gsap.to(marker, { autoAlpha: i === 0 ? 1 : 0, duration: d, delay: lead, ease: 'power2.inOut', overwrite: true });
        steps.forEach((s, j) => s.classList.toggle('is-active', j === i));
        current = i;

        // Pin exit: leaving the map screen, the 3D pin scales to 0 and the 2D map pin takes over
        if (!reduced) {
          gsap.to(flight, { exit: i === 0 ? 0 : 1, duration: instant ? 0 : 0.3, ease: 'power2.inOut', overwrite: 'auto', onUpdate: request });
          marker?.classList.toggle('is-out', i !== 0);
        }

        passCall?.kill();
        if (i === 2) {
          if (instant) pass.progress(1);
          else passCall = gsap.delayedCall(0.6, () => void pass.play(0));
        } else if (instant) {
          pass.pause(0);
        } else {
          passCall = gsap.delayedCall(d, () => void pass.pause(0));
        }
      };

      if (reduced) {
        flight.enabled = false;
        go(staticStep, true);
        return;
      }

      // --- Pin flight -------------------------------------------------------------------------
      flight.enabled = true;
      flight.p = 0;
      flight.drop = 1;
      flight.attach = 0;
      flight.squash = 1;
      flight.exit = 0;

      // Landing: time-based, never scrubbed (04-MOTION.md → Pin flight, stage 4)
      const land = gsap
        .timeline({ paused: true, onUpdate: request, onComplete: request, onReverseComplete: request })
        .fromTo(flight, { attach: 0 }, { attach: 1, duration: 0.25, ease: 'power2.inOut' }, 0)
        .fromTo(flight, { drop: 1 }, { drop: 0, duration: 0.7, ease: 'land' }, 0)
        // Impact is where the `land` ease first reaches 1 (~0.29s): squash and stretch there
        .to(
          flight,
          {
            keyframes: [
              { squash: 0.86, duration: 0.08, ease: 'power2.inOut' },
              { squash: 1.04, duration: 0.12, ease: 'power2.inOut' },
              { squash: 1, duration: 0.14, ease: 'power2.inOut' },
            ],
          },
          0.26,
        );
      const pinLabel = marker?.querySelector('.map-pin-label');
      const pinShadow = marker?.querySelector('.map-pin-shadow');
      // CSS reads these only while 3D is active (home.css → .map-pin). They sit on the label and
      // shadow themselves: the marker is also faded by screen changes, which overwrite its tweens.
      if (pinShadow) land.fromTo(pinShadow, { '--land-shadow': 0 }, { '--land-shadow': 1, duration: 0.7, ease: 'power2.inOut', immediateRender: false }, 0);
      // 150ms after impact, the label pops in
      if (pinLabel) land.fromTo(pinLabel, { '--land-label': 0 }, { '--land-label': 1, duration: 0.4, ease: 'expo.out', immediateRender: false }, 0.44);

      const hero = document.getElementById('hero');
      const flightTween = gsap.to(flight, {
        p: 1,
        ease: 'none',
        onUpdate: request,
        scrollTrigger: {
          trigger: hero ?? root,
          start: 'top top',
          endTrigger: root,
          end: 'top top',
          scrub: motion.flightScrub,
          invalidateOnRefresh: true,
        },
      });

      // --- Pinned section, three labels, snapping ----------------------------------------------
      const stepOf = (p: number) => (p < 0.25 ? 0 : p < 0.75 ? 1 : 2);
      const tl = gsap.timeline({
        scrollTrigger: {
          id: 'how-pin',
          trigger: root,
          start: 'top top',
          end: () => `+=${window.innerHeight * 3}`,
          pin: true,
          scrub: motion.scrub,
          invalidateOnRefresh: true,
          snap: { snapTo: 'labels', duration: { min: motion.snapMin, max: motion.snapMax }, ease: ease.travel, delay: 0.05 },
          onUpdate: (self) => go(stepOf(self.progress)),
          onRefresh: (self) => go(self.scroll() >= self.start ? stepOf(self.progress) : 0, true),
        },
      });
      tl.addLabel('map', 0).to({}, { duration: 1 }).addLabel('place').to({}, { duration: 1 }).addLabel('pass');

      // Landing: its own trigger, 2px before the pin starts, so snapping exactly onto the first
      // label (progress 0, which ScrollTrigger counts as "not entered") never reverses the landing
      const landTrigger = ScrollTrigger.create({
        trigger: root,
        start: 'top 2px',
        end: 'max',
        onEnter: () => void land.timeScale(1).play(),
        onLeaveBack: () => void land.timeScale(0.7 / 0.35).reverse(),
        onRefresh: (self) => void land.timeScale(1).progress(self.scroll() >= self.start ? 1 : 0).pause(),
      });

      // Measure the landing target relative to the pinned section, on refresh only
      const measure = () => {
        const st = ScrollTrigger.getById('how-pin');
        if (!st || !marker) return;
        const sec = root.getBoundingClientRect();
        const a = marker.getBoundingClientRect();
        flight.geo.pinStart = st.start;
        flight.geo.pinEnd = st.end;
        // The page never scrolls horizontally, so viewport x is page x
        flight.geo.targetX = a.left + a.width / 2;
        flight.geo.targetY = a.top + a.height / 2 - sec.top;
        flight.geo.targetWidth = a.width;
        // Text the travel path keeps clear of. Desktop: the boxes of the text columns it flies past.
        // Mobile (stacked layout): the product title's actual line ends, since it rises under the pin.
        const desktop = window.matchMedia('(min-width: 960px)').matches;
        let right = 0;
        if (desktop) {
          document.querySelectorAll<HTMLElement>('[data-flight-avoid]').forEach((el) => (right = Math.max(right, el.getBoundingClientRect().right)));
        } else {
          const title = root.querySelector('.how-title');
          if (title) {
            const range = document.createRange();
            range.selectNodeContents(title);
            for (const r of range.getClientRects()) right = Math.max(right, r.right);
          }
        }
        flight.geo.textRight = right;
        flight.geo.version += 1;
        request();
      };
      ScrollTrigger.addEventListener('refresh', measure);
      measure();

      return () => {
        ScrollTrigger.removeEventListener('refresh', measure);
        flightTween.scrollTrigger?.kill();
        landTrigger.kill();
        land.kill();
        pass.kill();
        passCall?.kill();
        taps?.kill();
        flight.enabled = false;
        request();
      };
    },
    { scope: section, dependencies: [reduced, staticStep], revertOnUpdate: true },
  );

  return (
    <section id="how" ref={section} aria-labelledby="how-h" className={cn('how bg-paper', reduced ? 'is-static' : 'is-pinned h-pin')}>
      <div className="how-grid container-hl">
        <div className="how-copy" data-flight-avoid>
          <h2 id="how-h" className="how-title font-display text-h2 font-semibold">
            {how.title}
          </h2>
          <ol className="how-steps">
            {how.steps.map((s, i) => {
              const body = (
                <>
                  <span className="how-num" aria-hidden>
                    {i + 1}
                  </span>
                  <span className="min-w-0">
                    <h3 className="how-step-title font-display font-semibold">{s.title}</h3>
                    <p className="how-step-body text-ink-2">{s.body}</p>
                  </span>
                </>
              );
              return (
                <li key={s.title} data-step={i} className={cn('how-step', i === (reduced ? staticStep : 0) && 'is-active')}>
                  {reduced ? (
                    <button type="button" className="how-step-btn" aria-pressed={staticStep === i} onClick={() => setStaticStep(i)}>
                      {body}
                    </button>
                  ) : (
                    <div className="how-step-btn">{body}</div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
        <div className="how-phone">
          <Phone label={how.phone.label} className="phone-fit">
            <StatusBar time={how.phone.time} />
            <div data-screen={0} className="phone-view">
              <MapScreen />
            </div>
            <div data-screen={1} className="phone-view flex flex-col">
              <PlaceScreen />
            </div>
            <div data-screen={2} className="phone-view">
              <PassScreen />
            </div>
            <CafeMarker />
            <Touch />
          </Phone>
          <MapCredit className="mt-3 text-center" />
        </div>
      </div>
    </section>
  );
}
