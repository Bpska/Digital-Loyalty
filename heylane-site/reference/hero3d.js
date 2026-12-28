// HeyLane hero: the approved ribbon symbol, extruded into a porcelain object.
// The pin knockout lifts out as a separate turmeric pin as you scroll.
import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

const UPPER = 'M 0 200 V 80 C 0 35 40 0 100 0 H 135 C 158 0 170 14 170 40 V 90 C 170 120 176 138 200 150 H 110 C 70 150 39 167 0 200 Z';
const LOWER = 'M 217 52 H 305 C 340 52 363 76 363 112 V 258 H 426 C 464 258 490 281 490 315 C 490 352 467 375 429 375 H 245 C 216 375 199 372 181 356 C 164 340 160 321 160 277 V 252 C 160 218 143 197 117 187 C 125 194 127 209 127 229 V 362 H 79 C 35 362 0 329 0 287 V 246 C 0 212 38 180 77 177 C 99 175 129 175 164 175 C 211 175 240 198 245 235 L 246 267 C 250 302 268 322 299 333 C 318 340 341 342 360 336 C 330 334 303 318 287 295 C 270 274 274 247 273 228 C 272 194 256 170 217 155 Z M 427 277 C 410.431 277 397 290.431 397 307 C 397 316 410 338 427 362 C 444 338 457 316 457 307 C 457 290.431 443.569 277 427 277';
const PIN = 'M 427 277 C 410.431 277 397 290.431 397 307 C 397 316 410 338 427 362 C 444 338 457 316 457 307 C 457 290.431 443.569 277 427 277 Z M 439 307 C 439 313.627 433.627 319 427 319 C 420.373 319 415 313.627 415 307 C 415 300.373 420.373 295 427 295 C 433.627 295 439 300.373 439 307 Z';

function shapesFrom(d, rule = 'evenodd') {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg"><path fill-rule="${rule}" d="${d}"/></svg>`;
  const data = new SVGLoader().parse(svg);
  return data.paths.flatMap((p) => SVGLoader.createShapes(p));
}

function extrude(shapes, depth, bevel) {
  const g = new THREE.ExtrudeGeometry(shapes, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.5, bevelSegments: 8, curveSegments: 40 });
  g.scale(1, -1, 1); // SVG y-down to 3D y-up
  return g;
}


const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = { out3: (t) => 1 - Math.pow(1 - t, 3), inOut: (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  bounce: (t) => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; } };

// One fixed, full-viewport canvas. World units = CSS pixels on the z = 0 plane,
// so the ribbon can sit exactly over the hero stage and the pin can fly to any DOM element.
function mount(opts) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { opts.stage && opts.stage.classList.add('no-webgl'); return null; }
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.3;
  const cv = renderer.domElement;
  cv.className = 'hl3d';
  document.body.appendChild(cv);

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture;
  const FOV = 30, camera = new THREE.PerspectiveCamera(FOV, 1, 1, 20000);

  const porcelain = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xF7F3EA), roughness: 0.38, metalness: 0, envMapIntensity: 1.0 });
  const turmeric = new THREE.MeshStandardMaterial({ color: new THREE.Color(0xF5B321), roughness: 0.32, metalness: 0, envMapIntensity: 0.8 });

  const ribbon = new THREE.Group();
  [extrude(shapesFrom(UPPER), 70, 7), extrude(shapesFrom(LOWER), 70, 7)].forEach((g) => { g.translate(-245, 187.5, -35); ribbon.add(new THREE.Mesh(g, porcelain)); });
  scene.add(ribbon);

  // Pin: centred on its own middle so it can fly freely. Tip sits 55 units below centre (before scaling).
  const pinGeo = extrude(shapesFrom(PIN), 40, 6); pinGeo.translate(-427, 319.5, -20);
  const pin = new THREE.Mesh(pinGeo, turmeric); scene.add(pin);
  const PIN_H = 85, PIN_TIP = 42.5, HOME = new THREE.Vector3(182, -132, 12); // knockout centre in ribbon space

  const key = new THREE.DirectionalLight('#fff3df', 3.6); key.position.set(-0.6, 0.8, 0.9); scene.add(key);
  const rim = new THREE.DirectionalLight('#9fe3c7', 1.4); rim.position.set(0.7, -0.2, -0.4); scene.add(rim);
  const fill = new THREE.DirectionalLight('#ffffff', 0.7); fill.position.set(0.3, 0.2, 1.2); scene.add(fill);
  scene.add(new THREE.AmbientLight('#ffffff', 0.2));

  let W = 1, H = 1;
  const resize = () => {
    W = innerWidth; H = innerHeight;
    renderer.setSize(W, H, false); cv.style.width = W + 'px'; cv.style.height = H + 'px';
    camera.aspect = W / H; camera.position.set(0, 0, (H / 2) / Math.tan(THREE.MathUtils.degToRad(FOV / 2)));
    camera.near = 1; camera.far = camera.position.z * 4; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();
  const toWorld = (x, y) => new THREE.Vector3(x - W / 2, H / 2 - y, 0);

  const st = { flight: 0, pinShown: 1, px: 0, py: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', (e) => { st.tx = e.clientX / W * 2 - 1; st.ty = e.clientY / H * 2 - 1; }, { passive: true });

  const clock = new THREE.Clock();
  const homeW = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  function frame() {
    const t = reduce ? 0 : clock.getElapsedTime();
    st.px += (st.tx - st.px) * 0.05; st.py += (st.ty - st.py) * 0.05;
    const r = opts.stage.getBoundingClientRect();
    const onStage = r.width > 0 && r.bottom > -200 && r.top < H + 200;
    ribbon.visible = onStage;
    // Ribbon: sized to the stage, tilts with the cursor, turns as the hero scrolls away
    const hp = clamp(-r.top / Math.max(1, r.height));
    const s = Math.min(r.width * 0.78, r.height * 1.05) / 490;
    const c = toWorld(r.left + r.width / 2, r.top + r.height / 2);
    ribbon.position.set(c.x, c.y + (reduce ? 0 : Math.sin(t * 0.9) * 8), 0);
    ribbon.scale.setScalar(s);
    ribbon.rotation.set(-0.18 + st.py * 0.12 + hp * 0.25, -0.35 + st.px * 0.22 + hp * 0.6 + Math.sin(t * 0.35) * 0.05, 0.04);
    ribbon.updateMatrixWorld();

    // Pin: home in the knockout → lift → travel → drop on the target
    homeW.copy(HOME); ribbon.localToWorld(homeW);
    const f = st.flight;
    const tgtEl = opts.target && opts.target();
    const tr = tgtEl && tgtEl.getBoundingClientRect();
    const targetS = tr && tr.width ? tr.width / 60 : s * 0.5;
    const tip = tr && tr.width ? toWorld(tr.left + tr.width / 2, tr.top + tr.height / 2) : homeW.clone();
    const tgt = tip.clone().add(new THREE.Vector3(0, PIN_TIP * targetS, 30));
    let pos, scl, ry, rx, rz;
    if (f <= 0.001) {
      pos = homeW.clone().add(new THREE.Vector3(0, 0, 0)); scl = s; ry = ribbon.rotation.y; rx = ribbon.rotation.x; rz = 0;
    } else {
      const lift = ease.out3(clamp(f / 0.22));
      const travel = ease.inOut(clamp((f - 0.18) / 0.62));
      const drop = clamp((f - 0.8) / 0.2);
      const liftPos = homeW.clone().add(new THREE.Vector3(-40 * s, 230 * s, 260));
      const above = tgt.clone().add(new THREE.Vector3(0, Math.min(220, H * 0.25), 120));
      // arc: home → lifted → (curve) → above target
      const mid = liftPos.clone().lerp(above, 0.5).add(new THREE.Vector3(0, H * 0.18, 260));
      const a = homeW.clone().lerp(liftPos, lift);
      const b1 = liftPos.clone().lerp(mid, travel), b2 = mid.clone().lerp(above, travel);
      pos = travel > 0 ? b1.lerp(b2, travel) : a;
      if (drop > 0) pos = above.clone().lerp(tgt, ease.bounce(drop));
      scl = THREE.MathUtils.lerp(s, targetS, ease.inOut(clamp((f - 0.15) / 0.7)));
      ry = THREE.MathUtils.lerp(ribbon.rotation.y, 0, lift) + Math.PI * 2 * travel;
      rx = THREE.MathUtils.lerp(ribbon.rotation.x, 0, lift);
      rz = Math.sin(travel * Math.PI) * 0.35;
    }
    const hover = f >= 1 && !reduce ? Math.sin(t * 2) * 1.5 : 0;
    pin.position.set(pos.x, pos.y + hover, pos.z);
    pin.rotation.set(rx, ry, rz);
    st.pinShown += ((opts.pinVisible ? +opts.pinVisible() : 1) - st.pinShown) * (reduce ? 1 : 0.15);
    pin.scale.setScalar(Math.max(0.0001, scl * st.pinShown));
    pin.visible = (f > 0 ? true : onStage) && st.pinShown > 0.02;
    if (ribbon.visible || pin.visible) renderer.render(scene, camera); else renderer.clear();
  }
  const loop = () => { frame(); requestAnimationFrame(loop); };
  loop();
  return { setFlight: (v) => { st.flight = reduce ? 0 : v; } };
}

window.HeyLane3D = { mount };
