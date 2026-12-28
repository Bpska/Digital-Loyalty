#!/usr/bin/env node
// Renders the Bhubaneswar map images once, from OpenFreeMap vector tiles (OpenStreetMap data),
// in the HeyLane map style (docs/06-ASSET-PROMPTS.md → Map imagery).
//
//   pnpm maps
//
// Output (committed; the site ships only these, never a map library):
//   public/images/maps/<name>.webp     the map image
//   content/maps.ts                    image sizes, anchor positions and routes that follow real roads
//
// Dev-only tools: maplibre-gl renders the map in a headless browser driven by playwright-core.
// No browser is downloaded: it uses the installed Chrome, then Edge. Set HEYLANE_BROWSER to a
// Chromium-based executable path to use another one.
//
// Attribution: OSM data needs "© OpenStreetMap contributors". Every map visual on the site
// shows "© OpenStreetMap contributors · OpenFreeMap" underneath (components/ui/MapCredit.tsx).

import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
const sharp = createRequire(createRequire(import.meta.url).resolve('next/package.json'))('sharp');

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outDir = join(root, 'public/images/maps');
const dataFile = join(root, 'content/maps.ts');

const TILES = 'https://tiles.openfreemap.org/planet';
const GLYPHS = 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf';
// Geist is not available as map glyphs, so labels use Noto Sans at the specified size and colour
const FONT = ['Noto Sans Regular'];

/** Palettes from docs/06-ASSET-PROMPTS.md. Values not in the doc are tints of the same family. */
const palettes = {
  light: {
    land: '#E8EDE6',
    park: '#D2E6D6',
    water: '#CFE3EA',
    building: '#DFE5DC',
    road: '#FFFFFF',
    roadMinor: '#FFFFFF',
    rail: '#D3D9D1',
    label: '#8A938E',
    halo: '#E8EDE6',
  },
  dark: {
    land: '#0F3E31',
    park: '#124536',
    water: '#0B3328',
    building: '#12432F',
    road: '#1B5747',
    roadMinor: '#174E3F',
    rail: '#14493A',
    label: '#5F8C7E',
    halo: '#0F3E31',
  },
};

function style(p, { labels = true } = {}) {
  const roadWidth = (major) => [
    'interpolate',
    ['exponential', 1.6],
    ['zoom'],
    12,
    major ? 2 : 0.6,
    15,
    major ? 9 : 3.4,
    17,
    major ? 22 : 11,
  ];
  const layers = [
    { id: 'land', type: 'background', paint: { 'background-color': p.land } },
    {
      id: 'park',
      type: 'fill',
      source: 'omt',
      'source-layer': 'park',
      paint: { 'fill-color': p.park },
    },
    {
      id: 'landcover-green',
      type: 'fill',
      source: 'omt',
      'source-layer': 'landcover',
      filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'farmland']]],
      paint: { 'fill-color': p.park, 'fill-opacity': 0.7 },
    },
    {
      id: 'landuse-green',
      type: 'fill',
      source: 'omt',
      'source-layer': 'landuse',
      filter: ['in', ['get', 'class'], ['literal', ['park', 'cemetery', 'pitch', 'stadium', 'playground', 'garden']]],
      paint: { 'fill-color': p.park },
    },
    { id: 'water', type: 'fill', source: 'omt', 'source-layer': 'water', paint: { 'fill-color': p.water } },
    {
      id: 'waterway',
      type: 'line',
      source: 'omt',
      'source-layer': 'waterway',
      paint: { 'line-color': p.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 12, 1, 16, 4] },
    },
    {
      id: 'building',
      type: 'fill',
      source: 'omt',
      'source-layer': 'building',
      minzoom: 14,
      paint: { 'fill-color': p.building },
    },
    {
      id: 'rail',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: ['==', ['get', 'class'], 'rail'],
      paint: { 'line-color': p.rail, 'line-width': 2 },
    },
    {
      id: 'road-minor',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'track']]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': p.roadMinor, 'line-width': roadWidth(false) },
    },
    {
      id: 'road-major',
      type: 'line',
      source: 'omt',
      'source-layer': 'transportation',
      filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary']]],
      layout: { 'line-cap': 'round', 'line-join': 'round' },
      paint: { 'line-color': p.road, 'line-width': roadWidth(true) },
    },
  ];
  if (labels) {
    layers.push(
      {
        id: 'road-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'transportation_name',
        filter: ['in', ['get', 'class'], ['literal', ['trunk', 'primary', 'secondary', 'tertiary']]],
        layout: {
          'symbol-placement': 'line',
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
          'text-font': FONT,
          'text-size': 11,
          'text-letter-spacing': 0.02,
          'symbol-spacing': 420,
        },
        paint: { 'text-color': p.label, 'text-halo-color': p.halo, 'text-halo-width': 1.4 },
      },
      {
        id: 'place-label',
        type: 'symbol',
        source: 'omt',
        'source-layer': 'place',
        filter: ['in', ['get', 'class'], ['literal', ['suburb', 'neighbourhood', 'quarter']]],
        layout: {
          'text-field': ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name']],
          'text-font': FONT,
          'text-size': 12,
          'text-letter-spacing': 0.04,
        },
        paint: { 'text-color': p.label, 'text-halo-color': p.halo, 'text-halo-width': 1.6 },
      },
    );
  }
  return {
    version: 8,
    glyphs: GLYPHS,
    sources: { omt: { type: 'vector', url: TILES, attribution: '© OpenStreetMap contributors · OpenFreeMap' } },
    layers,
  };
}

/**
 * Maps to render. `anchors` are wished-for positions (fractions of width/height); each is
 * snapped to the nearest real road node so markers and routes sit on streets.
 * `routes` connect two anchors along real roads.
 */
const maps = [
  {
    name: 'patia-light',
    // Patia, near KIIT Road, Bhubaneswar
    center: [85.8205, 20.3535],
    zoom: 15,
    // The phone map area: 362 × 604 design px (components/phone/MapScreen.tsx)
    width: 362,
    height: 604,
    pixelRatio: 3,
    palette: 'light',
    anchors: {
      me: [0.42, 0.44],
      cafe: [0.62, 0.25],
      salon: [0.24, 0.17],
      stay: [0.8, 0.43],
    },
    routes: { walk: { from: 'me', to: 'cafe' } },
  },
  {
    name: 'bhubaneswar-dark',
    center: [85.8235, 20.3325],
    zoom: 14,
    width: 640,
    height: 556,
    pixelRatio: 2,
    palette: 'dark',
    labels: true,
    // Start low on Nandankanan Road, end on the east–west road near its junction with the eastern
    // arterial: two roads, one turn
    anchors: {
      start: [0.4, 0.93],
      end: [0.72, 0.555],
    },
    // The ride reads as 2–3 arterial roads, not a stair-step through side streets (phase-1 review):
    // anchors snap to and the route runs on arterial roads only, turns are expensive, the polyline is
    // simplified at ~6px and the joins are rounded. Tertiary is included because in this frame only
    // Nandankanan Road is primary/secondary; the east–west road it meets is tertiary in OSM.
    arterial: ['trunk', 'primary', 'secondary', 'tertiary'],
    routes: { ride: { from: 'start', to: 'end', tolerance: 6, turnCost: 140, radius: 18 } },
  },
];

const page = (w, h) => `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="/maplibre-gl.css">
<style>html,body{margin:0;background:transparent}#map{width:${w}px;height:${h}px}</style>
</head><body><div id="map"></div><script type="module">
import * as m from '/maplibre-gl.mjs';
window.maplibregl = m.Map ? m : m.default;
window.mapReady = true;
</script></body></html>`;

async function serve() {
  const dist = join(root, 'node_modules/maplibre-gl/dist');
  let html = '';
  const server = createServer(async (req, res) => {
    const path = new URL(req.url ?? '/', 'http://x').pathname;
    // maplibre-gl v6 ships ES modules: serve its dist folder as is
    const name = /^\/[\w.-]+\.(mjs|css)$/.test(path) ? path.slice(1) : null;
    const body = name ? await readFile(join(dist, name)).catch(() => null) : null;
    if (body) {
      res.writeHead(200, { 'content-type': name.endsWith('.css') ? 'text/css' : 'application/javascript' });
      res.end(body);
    } else {
      res.writeHead(200, { 'content-type': 'text/html' });
      res.end(html);
    }
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  const { port } = /** @type {import('node:net').AddressInfo} */ (server.address());
  return { url: `http://127.0.0.1:${port}/`, setHtml: (h) => (html = h), close: () => server.close() };
}

async function launch() {
  const args = ['--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  if (process.env.HEYLANE_BROWSER) return chromium.launch({ executablePath: process.env.HEYLANE_BROWSER, args });
  for (const channel of ['chrome', 'msedge']) {
    try {
      return await chromium.launch({ channel, args });
    } catch {
      // try the next one
    }
  }
  throw new Error('No Chrome or Edge found. Set HEYLANE_BROWSER to a Chromium-based browser executable.');
}

/** Runs in the browser: renders the map, snaps anchors to roads and routes between them. */
async function renderInPage({ cfg, style }) {
  /* global maplibregl */
  const map = new maplibregl.Map({
    container: 'map',
    style,
    center: cfg.center,
    zoom: cfg.zoom,
    interactive: false,
    attributionControl: false,
    fadeDuration: 0,
    pixelRatio: cfg.pixelRatio,
    canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
  });
  await new Promise((resolve, reject) => {
    map.once('idle', resolve);
    map.on('error', (e) => reject(new Error(String(e?.error?.message ?? e))));
  });

  // Road graph from the rendered road layers, in CSS px of the map view
  const weights = { motorway: 0.6, trunk: 0.6, primary: 0.65, secondary: 0.75, tertiary: 0.85, minor: 1.5, service: 3, track: 4 };
  const features = map.queryRenderedFeatures({ layers: ['road-major', 'road-minor'] });
  const nodes = new Map(); // key -> {x, y, edges: Map<key, cost>}
  const SNAP = 2.5;
  const keyOf = (x, y) => `${Math.round(x / SNAP)},${Math.round(y / SNAP)}`;
  const node = (x, y) => {
    const k = keyOf(x, y);
    if (!nodes.has(k)) nodes.set(k, { k, x, y, edges: new Map() });
    return nodes.get(k);
  };
  for (const f of features) {
    if (cfg.arterial && !cfg.arterial.includes(f.properties.class)) continue;
    const w = weights[f.properties.class] ?? 1.2;
    const lines = f.geometry.type === 'LineString' ? [f.geometry.coordinates] : f.geometry.type === 'MultiLineString' ? f.geometry.coordinates : [];
    for (const line of lines) {
      let prev = null;
      for (const c of line) {
        const p = map.project(c);
        const n = node(p.x, p.y);
        if (prev && prev !== n) {
          const cost = Math.hypot(n.x - prev.x, n.y - prev.y) * w;
          const old = prev.edges.get(n.k);
          if (old === undefined || cost < old) {
            prev.edges.set(n.k, cost);
            n.edges.set(prev.k, cost);
          }
        }
        prev = n;
      }
    }
  }
  const W = cfg.width;
  const H = cfg.height;
  const inside = (n) => n.x > 12 && n.x < W - 12 && n.y > 12 && n.y < H - 12;
  // Tile clipping can leave small pieces unconnected: route only on the largest connected network
  const seen = new Set();
  let network = [];
  for (const start of nodes.values()) {
    if (seen.has(start.k)) continue;
    const comp = [];
    const stack = [start];
    seen.add(start.k);
    while (stack.length) {
      const n = stack.pop();
      comp.push(n);
      for (const k of n.edges.keys()) {
        if (!seen.has(k)) {
          seen.add(k);
          stack.push(nodes.get(k));
        }
      }
    }
    if (comp.length > network.length) network = comp;
  }
  const all = network.filter((n) => n.edges.size > 0 && inside(n));
  const nearest = (fx, fy) => {
    const x = fx * W;
    const y = fy * H;
    let best = null;
    let bd = Infinity;
    for (const n of all) {
      // Prefer junctions and through-roads: they read as real places on a map
      const d = Math.hypot(n.x - x, n.y - y) - (n.edges.size > 2 ? 6 : 0);
      if (d < bd) {
        bd = d;
        best = n;
      }
    }
    return best;
  };
  const anchors = {};
  const anchorNodes = {};
  for (const [name, [fx, fy]] of Object.entries(cfg.anchors)) {
    const n = nearest(fx, fy);
    anchorNodes[name] = n;
    anchors[name] = { x: +(n.x / W).toFixed(4), y: +(n.y / H).toFixed(4) };
  }

  /**
   * Shortest path along the road graph. With `turnCost`, the search runs over directed edges and
   * each change of direction costs turnCost × (1 − cos θ), so the route keeps to few, long roads.
   */
  const dijkstra = (a, b, turnCost = 0) => {
    const sk = (prev, k) => `${prev}>${k}`;
    const startKey = sk('', a.k);
    const dist = new Map([[startKey, 0]]);
    const back = new Map();
    const done = new Set();
    // Small graphs: a linear scan for the minimum is fast enough
    const open = new Set([startKey]);
    let goal = null;
    while (open.size) {
      let key = null;
      let best = Infinity;
      for (const o of open) {
        const d = dist.get(o);
        if (d < best) {
          best = d;
          key = o;
        }
      }
      open.delete(key);
      done.add(key);
      const [prevK, k] = key.split('>');
      if (k === b.k) {
        goal = key;
        break;
      }
      const n = nodes.get(k);
      const p = prevK ? nodes.get(prevK) : null;
      for (const [nk, cost] of n.edges) {
        if (nk === prevK) continue;
        const next = sk(k, nk);
        if (done.has(next)) continue;
        let turn = 0;
        if (p && turnCost) {
          const m = nodes.get(nk);
          const ax = n.x - p.x;
          const ay = n.y - p.y;
          const bx = m.x - n.x;
          const by = m.y - n.y;
          const cos = (ax * bx + ay * by) / ((Math.hypot(ax, ay) || 1) * (Math.hypot(bx, by) || 1));
          turn = turnCost * (1 - cos);
        }
        const nd = best + cost + turn;
        if (nd < (dist.get(next) ?? Infinity)) {
          dist.set(next, nd);
          back.set(next, key);
          open.add(next);
        }
      }
    }
    if (!goal) return null;
    const pts = [];
    for (let key = goal; key; key = back.get(key)) pts.unshift(nodes.get(key.split('>')[1]));
    return pts;
  };

  /** Polyline → SVG path. With `radius`, every join is rounded with a quadratic curve. */
  const toPath = (pts, radius = 0) => {
    const f = (v) => v.toFixed(1);
    if (!radius || pts.length < 3) return pts.map((p, i) => `${i ? 'L' : 'M'}${f(p.x)} ${f(p.y)}`).join(' ');
    let d = `M${f(pts[0].x)} ${f(pts[0].y)}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [a, p, b] = [pts[i - 1], pts[i], pts[i + 1]];
      const la = Math.hypot(p.x - a.x, p.y - a.y) || 1;
      const lb = Math.hypot(b.x - p.x, b.y - p.y) || 1;
      const r = Math.min(radius, la / 2, lb / 2);
      const p1 = { x: p.x - ((p.x - a.x) / la) * r, y: p.y - ((p.y - a.y) / la) * r };
      const p2 = { x: p.x + ((b.x - p.x) / lb) * r, y: p.y + ((b.y - p.y) / lb) * r };
      d += ` L${f(p1.x)} ${f(p1.y)} Q${f(p.x)} ${f(p.y)} ${f(p2.x)} ${f(p2.y)}`;
    }
    const z = pts[pts.length - 1];
    return `${d} L${f(z.x)} ${f(z.y)}`;
  };

  // Douglas–Peucker, so the SVG path stays small
  const simplify = (pts, tol) => {
    if (pts.length < 3) return pts;
    const [a, b] = [pts[0], pts[pts.length - 1]];
    let idx = -1;
    let max = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const p = pts[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.hypot(dx, dy) || 1;
      const d = Math.abs(dy * p.x - dx * p.y + b.x * a.y - b.y * a.x) / len;
      if (d > max) {
        max = d;
        idx = i;
      }
    }
    if (max <= tol) return [a, b];
    return [...simplify(pts.slice(0, idx + 1), tol).slice(0, -1), ...simplify(pts.slice(idx), tol)];
  };

  const routes = {};
  for (const [name, r] of Object.entries(cfg.routes ?? {})) {
    const pts = dijkstra(anchorNodes[r.from], anchorNodes[r.to], r.turnCost ?? 0);
    if (!pts) throw new Error(`No road route for ${name}`);
    routes[name] = toPath(simplify(pts, r.tolerance ?? 0.8), r.radius ?? 0);
  }
  return { anchors, routes };
}

async function main() {
  await mkdir(outDir, { recursive: true });
  const server = await serve();
  const browser = await launch();
  const results = {};
  try {
    for (const cfg of maps) {
      const ctx = await browser.newContext({ viewport: { width: cfg.width, height: cfg.height }, deviceScaleFactor: cfg.pixelRatio });
      const tab = await ctx.newPage();
      tab.on('pageerror', (e) => console.error(`[${cfg.name}]`, e.message));
      server.setHtml(page(cfg.width, cfg.height));
      await tab.goto(server.url);
      await tab.waitForFunction(() => window.mapReady === true);
      const s = style(palettes[cfg.palette], { labels: cfg.labels !== false });
      const data = await tab.evaluate(renderInPage, { cfg, style: s });
      const file = join(outDir, `${cfg.name}.webp`);
      // Screenshot as PNG, ship WebP (phase 4b: the PNGs were 200-430 KB each). Uses the sharp that Next installs.
      const png = await tab.locator('#map').screenshot({ omitBackground: false });
      await sharp(png).webp({ quality: 82, effort: 5 }).toFile(file);
      results[cfg.name] = {
        src: `/images/maps/${cfg.name}.webp`,
        width: cfg.width,
        height: cfg.height,
        pixelRatio: cfg.pixelRatio,
        center: cfg.center,
        zoom: cfg.zoom,
        ...data,
      };
      console.log(`✓ ${cfg.name}.png  ${cfg.width * cfg.pixelRatio}×${cfg.height * cfg.pixelRatio}`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.close();
  }

  const ts = `// GENERATED by scripts/render-maps.mjs (pnpm maps). Do not edit by hand.
// Real OpenStreetMap streets via OpenFreeMap; credit them under every map visual.
// Anchors are fractions of the image size; routes are SVG paths in the image's CSS px (viewBox 0 0 width height).

export type MapAnchor = { x: number; y: number };

export type MapImage = {
  src: string;
  width: number;
  height: number;
  pixelRatio: number;
  center: [number, number];
  zoom: number;
  anchors: Record<string, MapAnchor>;
  routes: Record<string, string>;
};

export const mapCredit = '© OpenStreetMap contributors · OpenFreeMap';

export const maps = ${JSON.stringify(results, null, 2)} as const satisfies Record<string, MapImage>;
`;
  await writeFile(dataFile, ts);
  console.log(`✓ ${dataFile.replace(root + '\\', '').replace(root + '/', '')}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
