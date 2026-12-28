'use client';

/* eslint-disable react-hooks/immutability -- R3F: three.js objects (materials, scene, scratch
   vectors) are mutated imperatively in the frame loop by design; none of them is React state. */

import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useRef } from 'react';
import {
  AmbientLight,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  MathUtils,
  Mesh,
  MeshStandardMaterial,
  PMREMGenerator,
  Plane,
  Vector3,
  type Shape,
} from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { useAnchor } from '../useAnchor';
import { frameControl } from '../scene-store';
import { flight, LAND_DROP } from '../flight';
import { SYMBOL_MAIN_KNOCKOUT, SYMBOL_PIN, SYMBOL_TOP } from '../symbol-paths';

/*
 * The hero symbol and the pin flight (docs/04-MOTION.md). Everything here is screen space in CSS px:
 * the pixel camera maps 1 world unit to 1 px on z = 0, so a screen point (x, y) is world
 * (x − w/2, h/2 − y). The DOM side (PinFlight) writes `flight`; this view only reads it.
 */

// Symbol artwork is 490 × 375 SVG units; its centre becomes the ribbon origin
const ART_W = 490;
const ART_CX = 245;
const ART_CY = 187.5;
// Pin bbox: x 397–457, y 277–362. Centre (427, 319.5); the tip is 42.5 units below the centre.
const PIN_CX = 427;
const PIN_CY = 319.5;
const PIN_W = 60;
const PIN_H = 85;
const PIN_TIP = 42.5;
/** Minimum on-screen pin height during travel, px (phase-1 review) */
const MIN_PIN_H = { desktop: 56, mobile: 44 };
const RIBBON_DEPTH = 70;
const PIN_DEPTH = 40;
/** Knockout centre in ribbon space */
const HOME = new Vector3(PIN_CX - ART_CX, -(PIN_CY - ART_CY), 0);

const DEG = Math.PI / 180;
const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const smoothstep = (a: number, b: number, v: number) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const power2Out = (t: number) => 1 - (1 - t) * (1 - t);
const power2InOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function shapesFrom(d: string): Shape[] {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="evenodd" d="${d}"/></svg>`;
  return new SVGLoader().parse(svg).paths.flatMap((p) => SVGLoader.createShapes(p));
}

/** Extrudes an SVG path and turns it to y-up with a proper rotation (a negative scale would flip winding) */
function extrude(d: string, depth: number, bevel: number, cx: number, cy: number) {
  const g = new ExtrudeGeometry(shapesFrom(d), {
    depth,
    bevelEnabled: true,
    bevelThickness: bevel,
    // bevelSize ≤ 0.5 × bevelThickness avoids artefacts (04-MOTION.md)
    bevelSize: bevel * 0.5,
    bevelSegments: 3,
    curveSegments: 16,
  });
  g.rotateX(Math.PI);
  g.translate(-cx, cy, depth / 2);
  g.computeVertexNormals();
  return g;
}

type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number };

export default function HeroSymbol() {
  const stage = useAnchor('hero-stage');
  const heroCopy = useAnchor('hero-copy');
  const heroSection = useAnchor('hero');
  const gl = useThree((s) => s.gl);
  const scene = useThree((s) => s.scene);
  const size = useThree((s) => s.size);

  const ribbon = useRef<Group>(null);
  const pin = useRef<Mesh>(null);
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0 });
  const shown = useRef(false);
  const animating = useRef(false);

  const { ribbonGeos, pinGeo, porcelain, gold } = useMemo(
    () => ({
      ribbonGeos: [extrude(SYMBOL_TOP, RIBBON_DEPTH, 7, ART_CX, ART_CY), extrude(SYMBOL_MAIN_KNOCKOUT, RIBBON_DEPTH, 7, ART_CX, ART_CY)],
      pinGeo: extrude(SYMBOL_PIN, PIN_DEPTH, 6, PIN_CX, PIN_CY),
      // Opaque, always: a transparent extrusion shows its inner faces and sorts badly (phase-1 review).
      // The ribbon leaves behind the hero's edge instead (clip plane below), never by fading.
      porcelain: new MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.38, metalness: 0 }),
      gold: new MeshStandardMaterial({ color: 0xf5b321, roughness: 0.3, metalness: 0, envMapIntensity: 0.8 }),
    }),
    [],
  );

  // The ribbon is clipped at the hero's edge (and, on mobile, above the copy) so it tucks away
  // behind the section instead of fading. Only the porcelain material carries the plane.
  const clip = useMemo(() => new Plane(new Vector3(0, 1, 0), 1e6), []);
  useEffect(() => {
    gl.localClippingEnabled = true;
    porcelain.clippingPlanes = [clip];
    porcelain.needsUpdate = true;
  }, [gl, porcelain, clip]);

  // Studio-like reflections without fetching an HDR: three's RoomEnvironment through PMREM
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = env;
    frameControl.request();
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene]);

  useEffect(
    () => () => {
      ribbonGeos.forEach((g) => g.dispose());
      pinGeo.dispose();
      porcelain.dispose();
      gold.dispose();
      document.documentElement.classList.remove('has-3d');
      frameControl.setAnimating('hero-symbol', false);
    },
    [ribbonGeos, pinGeo, porcelain, gold],
  );

  // Pointer tilt, desktop only (max 10°)
  useEffect(() => {
    if (!window.matchMedia('(pointer: fine)').matches) return;
    const onMove = (e: PointerEvent) => {
      pointer.current.tx = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.ty = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, []);

  // Scratch objects, so the frame allocates nothing
  const tmp = useMemo(() => ({ dummy: new Group(), v: new Vector3() }), []);
  const curve = useRef<{ key: string; p0: Pose; c1: [number, number]; c2: [number, number]; p3: [number, number] } | null>(null);

  useFrame((state) => {
    const r = ribbon.current;
    const p = pin.current;
    const a = stage.rect.current;
    if (!r || !p || !a.ready) return;

    const vw = size.width;
    const vh = size.height;
    const mobile = vw < 960;
    const live = flight.enabled;
    const t = state.clock.elapsedTime;

    // Ribbon: constant size, ~38% of the viewport width on desktop and 72% on mobile, capped at 560px
    // and never taller than its stage allows (tablets); the hero fallback uses the same rule
    const s = Math.min(560, vw * (mobile ? 0.72 : 0.38), a.height * 1.25) / ART_W;
    const stageCx = a.pageLeft + a.width / 2;
    const stageCy = a.pageTop + a.height / 2;

    /**
     * Ribbon pose for a scroll position: parallax up at 0.6×, turn ≤ 25° on y, scale 1 → 0.9 as the
     * hero leaves. It never fades: the hero's edge and the opaque header hide it (clip plane).
     */
    const ribbonAt = (scroll: number, withIdle: boolean) => {
      const hp = clamp01(scroll / vh);
      const float = withIdle ? Math.sin((t * Math.PI * 2) / 4) * 6 : 0;
      const pt = pointer.current;
      return {
        x: stageCx,
        y: stageCy - scroll * 0.6 + float,
        rx: -0.16 + (withIdle ? pt.y * 10 * DEG : 0),
        ry: -0.32 + hp * 25 * DEG + (withIdle ? pt.x * 10 * DEG : 0),
        rz: 0.04,
        k: 1 - 0.1 * power2InOut(hp),
      };
    };

    // The ribbon follows the real scroll, so it can never be left behind over later sections when
    // the scrubbed flight lags (fast jumps, nav links). The pin follows the scrubbed progress; while it
    // lifts it stays attached to the real knockout and blends into the precomputed path (no jump).
    const scroll = window.scrollY;
    const pt = pointer.current;
    pt.x += (pt.tx - pt.x) * 0.06;
    pt.y += (pt.ty - pt.y) * 0.06;

    const rp = live ? ribbonAt(scroll, true) : { ...ribbonAt(0, false), y: stageCy - scroll };
    r.position.set(rp.x - vw / 2, vh / 2 - rp.y, 0);
    r.rotation.set(rp.rx, rp.ry, rp.rz);
    r.scale.setScalar(s * rp.k);
    // Clip line in screen px: the hero's bottom edge, or on mobile (copy below the stage) the top of
    // the copy, so the ribbon slides behind the section edge and never over the headline
    const hs = heroSection.rect.current;
    const hc = heroCopy.rect.current;
    let edge = hs.ready ? hs.pageTop + hs.height : Infinity;
    if (hc.ready && hc.pageTop > a.pageTop + a.height * 0.5) edge = Math.min(edge, hc.pageTop - 8);
    const edgeY = edge - scroll;
    clip.constant = -(vh / 2 - Math.min(edgeY, 1e5));
    r.visible = rp.y > -a.height && rp.y < vh + a.height && rp.y - a.height * 0.6 < edgeY;
    r.updateMatrixWorld();

    // Pin home: the knockout, in world space, for a given ribbon pose
    const homeOf = (pose: ReturnType<typeof ribbonAt>) => {
      const d = tmp.dummy;
      d.position.set(pose.x - vw / 2, vh / 2 - pose.y, 0);
      d.rotation.set(pose.rx, pose.ry, pose.rz);
      d.scale.setScalar(s * pose.k);
      d.updateMatrixWorld();
      return tmp.v.copy(HOME).applyMatrix4(d.matrixWorld);
    };

    let pose: Pose;
    if (!live || flight.p <= 0.0001) {
      const h = homeOf(rp);
      pose = { x: h.x, y: h.y, z: h.z, rx: rp.rx, ry: rp.ry, rz: rp.rz, s: s * rp.k };
    } else {
      // Precomputed travel curve (screen space). Recomputed only after a refresh or resize.
      const key = `${flight.geo.version}:${vw}:${vh}`;
      const g = flight.geo;
      const targetS = g.targetWidth / PIN_W;
      const minS = (mobile ? MIN_PIN_H.mobile : MIN_PIN_H.desktop) / PIN_H;
      if (!curve.current || curve.current.key !== key) {
        const liftPose = ribbonAt(0.2 * g.pinStart, false);
        const h = homeOf(liftPose);
        const p0: Pose = { x: h.x + vw / 2, y: vh / 2 - h.y, z: h.z + 80, rx: 0, ry: 0, rz: 0, s };
        // Above the map anchor at the moment the section pins: section top = 0 on screen
        // The path stays out of the text (phase-1 review). A cubic bezier lies inside the hull of its
        // control points, so keeping c1, c2 and p3 right of the bound keeps the whole travel there.
        // Mobile: a right gutter at ≥ 78% of the width; the move onto the café happens in the final
        // 160px drop (landing). Desktop: right of the text column + 24px; p3 is directly above the café.
        const halfW = (PIN_W * Math.max(s, minS)) / 2;
        const bound = mobile
          ? Math.min(vw - halfW - 6, Math.max(vw * 0.78 + halfW, g.textRight + 8 + halfW))
          : g.textRight + 24 + halfW;
        const atLeast = (x: number) => Math.max(bound, x);
        const p3: [number, number] = [mobile ? bound : atLeast(g.targetX), g.targetY - LAND_DROP - PIN_TIP * targetS];
        const c1: [number, number] = mobile ? [atLeast(p0.x + vw * 0.1), p0.y + vh * 0.3] : [atLeast(p0.x + vw * 0.04), p0.y + vh * 0.32];
        const c2: [number, number] = mobile ? [bound, p3[1] - vh * 0.12] : [atLeast(p3[0] - vw * 0.12), p3[1] + vh * 0.1];
        curve.current = { key, p0, c1, c2, p3 };
      }
      const { p0, c1, c2, p3 } = curve.current;

      if (flight.p <= 0.2) {
        // Lift: out of the knockout, 80px towards the camera, turning to face the viewer
        const lp = power2Out(flight.p / 0.2);
        const lifted = rp;
        const h = homeOf(lifted);
        pose = {
          x: h.x,
          y: h.y,
          z: h.z + 80 * lp,
          rx: MathUtils.lerp(lifted.rx, 0, lp),
          ry: MathUtils.lerp(lifted.ry, 0, lp),
          rz: MathUtils.lerp(lifted.rz, 0, lp),
          s,
        };
        // Blend into the precomputed start point so lift → travel is seamless
        const k = smoothstep(0.6, 1, lp);
        const sx = MathUtils.lerp(h.x + vw / 2, p0.x, k);
        const sy = MathUtils.lerp(vh / 2 - h.y, p0.y, k);
        pose.x = sx - vw / 2;
        pose.y = vh / 2 - sy;
      } else {
        // Travel: one bezier and a 10° bank into the curve. The pin stays front-facing: its one full
        // turn on y happens early (20–45% of the travel, power2.inOut), then it holds at 0°.
        const tp = clamp01((flight.p - 0.2) / 0.7);
        const e = power2InOut(tp);
        const u = 1 - e;
        const bx = u * u * u * p0.x + 3 * u * u * e * c1[0] + 3 * u * e * e * c2[0] + e * e * e * p3[0];
        const by = u * u * u * p0.y + 3 * u * u * e * c1[1] + 3 * u * e * e * c2[1] + e * e * e * p3[1];
        const dx = 3 * u * u * (c1[0] - p0.x) + 6 * u * e * (c2[0] - c1[0]) + 3 * e * e * (p3[0] - c2[0]);
        const dy = 3 * u * u * (c1[1] - p0.y) + 6 * u * e * (c2[1] - c1[1]) + 3 * e * e * (p3[1] - c2[1]);
        const len = Math.hypot(dx, dy) || 1;
        pose = {
          x: bx - vw / 2,
          y: vh / 2 - by,
          z: p0.z * u,
          rx: 0,
          ry: Math.PI * 2 * power2InOut(clamp01((tp - 0.2) / 0.25)),
          rz: -(dx / len) * 10 * DEG * Math.sin(Math.PI * e),
          // Never smaller than 56px (desktop) / 44px (mobile) on screen while travelling
          s: Math.max(minS, MathUtils.lerp(s, targetS, e)),
        };
      }

      // Land and park: blend onto the live map anchor (no lag while pinned), then drop with `land`
      if (flight.attach > 0) {
        const sy = window.scrollY;
        const sectionTop = sy < g.pinStart ? g.pinStart - sy : sy <= g.pinEnd ? 0 : g.pinEnd - sy;
        const tipX = g.targetX;
        const tipY = sectionTop + g.targetY - LAND_DROP * flight.drop;
        const cy = tipY - PIN_TIP * targetS * flight.squash;
        const k = flight.attach;
        pose = {
          x: MathUtils.lerp(pose.x, tipX - vw / 2, k),
          y: MathUtils.lerp(pose.y, vh / 2 - cy, k),
          z: MathUtils.lerp(pose.z, 0, k),
          rx: MathUtils.lerp(pose.rx, 0, k),
          ry: MathUtils.lerp(pose.ry, Math.PI * 2, k),
          rz: MathUtils.lerp(pose.rz, 0, k),
          s: MathUtils.lerp(pose.s, targetS, k),
        };
      }
    }

    const shrink = live ? 1 - flight.exit : 1;
    p.position.set(pose.x, pose.y, pose.z);
    p.rotation.set(pose.rx, pose.ry, pose.rz);
    const squash = live && flight.attach > 0 ? flight.squash : 1;
    p.scale.set(pose.s * shrink * (2 - squash), pose.s * shrink * squash, pose.s * shrink);
    p.visible = shrink > 0.001 && (live ? flight.p > 0.0001 || r.visible : r.visible);

    // Keep drawing while the hero is on screen (idle float, pointer easing). Only on change:
    // setAnimating also requests a frame.
    const animate = live && r.visible;
    if (animate !== animating.current) {
      animating.current = animate;
      frameControl.setAnimating('hero-symbol', animate);
    }

    if (!shown.current) {
      shown.current = true;
      document.documentElement.classList.add('has-3d');
    }
  });

  return (
    <>
      <primitive object={useMemo(() => new AmbientLight('#ffffff', 0.2), [])} />
      <primitive
        object={useMemo(() => {
          const l = new DirectionalLight('#fff3df', 3.4);
          l.position.set(-0.6, 0.8, 0.9);
          return l;
        }, [])}
      />
      <primitive
        object={useMemo(() => {
          const l = new DirectionalLight('#cfeee0', 1.2);
          l.position.set(0.7, -0.2, -0.4);
          return l;
        }, [])}
      />
      <primitive
        object={useMemo(() => {
          const l = new DirectionalLight('#ffffff', 0.7);
          l.position.set(0.3, 0.2, 1.2);
          return l;
        }, [])}
      />
      {/* Rim light from behind-left: the pin's bevel edge catches it, so its thickness reads on paper */}
      <primitive
        object={useMemo(() => {
          const l = new DirectionalLight('#fff6e6', 2.6);
          l.position.set(-0.85, 0.35, -0.7);
          return l;
        }, [])}
      />
      <group ref={ribbon}>
        {ribbonGeos.map((g, i) => (
          <mesh key={i} geometry={g} material={porcelain} />
        ))}
      </group>
      <mesh ref={pin} geometry={pinGeo} material={gold} />
    </>
  );
}
