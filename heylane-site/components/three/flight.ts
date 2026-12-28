'use client';

/**
 * Shared state for the hero symbol and the pin flight (docs/04-MOTION.md → The 3D logo and pin flight).
 *
 * The DOM side (components/sections/customer/PinFlight.tsx) owns every ScrollTrigger and timeline
 * and writes plain numbers here. The 3D view (components/three/views/HeroSymbol.tsx) only reads them
 * inside its frame, which runs from the GSAP ticker after Lenis and ScrollTrigger in the same tick.
 * No React state, no layout reads per frame.
 */
export const flight = {
  /** false with reduced motion: the symbol is static and the pin stays in its knockout */
  enabled: false,
  /** Scrubbed flight progress (scrub 1.2): lift 0–0.2, travel 0.2–0.9, hold above the map 0.9–1 */
  p: 0,
  /** Landing, time-based: 1 = 160px above the map anchor, 0 = on it (eased with `land`) */
  drop: 1,
  /** 0 = follow the travel path, 1 = parked on the live map anchor (no lag) */
  attach: 0,
  /** Squash and stretch on impact: scaleY */
  squash: 1,
  /** Exit when the phone leaves the map screen: 0 = shown, 1 = scaled to 0 */
  exit: 0,
  /** Measured on ScrollTrigger refresh only */
  geo: {
    /** Scroll position where the product section pins (end of the flight) and unpins */
    pinStart: 1,
    pinEnd: 1,
    /** Map anchor (pin tip) relative to the pinned section's top-left, in px, and the section's page-left */
    targetX: 0,
    targetY: 0,
    /** On-screen width the pin has when parked on the map, px */
    targetWidth: 34,
    /** Right edge of the text the flight path must avoid, viewport px (desktop: text column; mobile: the product title) */
    textRight: 0,
    /** Bumped on every refresh so the view recomputes its bezier control points */
    version: 0,
  },
};

export type FlightState = typeof flight;

/** Distance the pin falls on landing, px (04-MOTION.md) */
export const LAND_DROP = 160;
