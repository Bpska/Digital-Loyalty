import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import L from 'leaflet';
import { CircleMarker, MapContainer, Popup, TileLayer, Tooltip, useMapEvents } from 'react-leaflet';
import { apiClient } from '@/shared/api/client';
import {
  distanceMeters, extendsStreetSearch, movedEnough, settleDelay, viewportMode, wrapLongitude,
  type Bounds, type Point, type Viewport,
} from './laneMapViewport';

type Filters = { categories: string[]; keyword: string };
type Search = Filters & { kind: 'viewport' | 'discovery' | 'street-expansion'; center: Point; zoom: number; bounds?: Bounds };
type Place = Point & { id: string; businessId: string; branchId: string; businessName: string; branchName: string; categoryKey: string; address: string };
type Cluster = Point & { id: string; count: number; bounds: Bounds };
type Results = { mode: 'world' | 'regional' | 'detailed'; items: Place[]; pins: Place[]; clusters: Cluster[]; nextCursor: string | null };
type Applied = { request: Search; viewport: Viewport; results: Results };
type Camera = { center: Point; zoom: number; bounds?: Bounds };
const fallback = { latitude: 20.2961, longitude: 85.8245 };
const initialZoom = 14;
const button = 'rounded-xl border border-[#EFE2D3] bg-white px-3 py-2 text-sm font-semibold disabled:opacity-50';
const categories = [
  ['cafe', 'Cafés'], ['restaurant', 'Restaurants'], ['stay', 'Stays'], ['salon', 'Salons'],
  ['clinic', 'Clinics'], ['pharmacy', 'Pharmacies'], ['grocery', 'Groceries'], ['ride', 'Rides'], ['retail', 'Retail'],
];

function viewport(map: L.Map): Viewport | null {
  const { clientWidth: width, clientHeight: height } = map.getContainer();
  if (!width || !height) return null;
  const bounds = map.getBounds();
  const center = map.getCenter().wrap();
  const fullWorld = bounds.getEast() - bounds.getWest() >= 360;
  const area = {
    south: Math.max(-90, bounds.getSouth()), north: Math.min(90, bounds.getNorth()),
    west: fullWorld ? -180 : wrapLongitude(bounds.getWest()),
    east: fullWorld ? 180 : wrapLongitude(bounds.getEast()),
  };
  if (area.south >= area.north || area.west === area.east) return null;
  return { center: { latitude: center.lat, longitude: center.lng }, bounds: area, zoom: map.getZoom(), width };
}

function CameraEvents({ visible, command, onSettled, onMoving }: {
  visible: boolean; command: Camera | null; onSettled: (value: Viewport) => void; onMoving: () => void;
}) {
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const lastCommand = useRef<Camera | null>(null);
  const map = useMapEvents({
    movestart() { clearTimeout(timer.current); if (visible) onMoving(); },
    moveend() { schedule(); },
    resize() { schedule(); },
  });
  function schedule() {
    clearTimeout(timer.current);
    if (visible) timer.current = setTimeout(() => {
      const next = viewport(map);
      if (next) onSettled(next);
    }, settleDelay);
  }
  useEffect(() => {
    if (!visible) return;
    map.invalidateSize({ pan: false });
    schedule();
    return () => clearTimeout(timer.current);
  }, [map, visible]);
  useEffect(() => {
    if (!command || command === lastCommand.current || !visible) return;
    lastCommand.current = command;
    const { center, zoom, bounds } = command;
    onMoving();
    if (bounds && bounds.north > bounds.south && bounds.east !== bounds.west) {
      map.fitBounds([[bounds.south, bounds.west], [bounds.north, bounds.east + (bounds.east < bounds.west ? 360 : 0)]],
        { animate: false, padding: [24, 24], maxZoom: 19 });
    } else {
      map.setView([center.latitude, center.longitude], zoom, { animate: false });
    }
    schedule(); // Leaflet can skip moveend for an unchanged camera.
  }, [map, command, visible]);
  return null;
}

function readLocation() {
  return new Promise<Point>((resolve, reject) => {
    if (!navigator.geolocation) { reject(new Error('Location unavailable')); return; }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ latitude: coords.latitude, longitude: coords.longitude }),
      reject, { timeout: 7000, maximumAge: 60000 },
    );
  });
}

function searchFor(view: Viewport, filters: Filters, kind: Search['kind'] = 'viewport'): Search {
  return { ...filters, kind, center: view.center, zoom: view.zoom, ...(kind === 'viewport' && { bounds: view.bounds }) };
}

export default function LaneViewSearch({ savedCenter, laneMapPath }: { savedCenter?: Point; laneMapPath: string }) {
  const [list, setList] = useState(false);
  const [device, setDevice] = useState<Point | null>(null);
  const [camera, setCamera] = useState<Camera | null>(null);
  const [current, setCurrent] = useState<Viewport | null>(null);
  const [moving, setMoving] = useState(false);
  const [applied, setApplied] = useState<Applied | null>(null);
  const [pending, setPending] = useState<'search' | 'page' | null>(null);
  const [failed, setFailed] = useState<{ request: Search; viewport: Viewport; cursor?: string } | null>(null);
  const [filters, setFilters] = useState<Filters>({ categories: [], keyword: '' });
  const [keyword, setKeyword] = useState('');
  const [manual, setManual] = useState('');
  const [matches, setMatches] = useState<{ display_name: string; lat: string; lon: string }[]>([]);
  const [notice, setNotice] = useState('');
  const [locating, setLocating] = useState(false);
  const requestRef = useRef<{ controller: AbortController; key: string; viewport: Viewport; kind: Search['kind'] } | null>(null);
  const intent = useRef<{ kind: Search['kind']; center?: Point } | null>(null);
  const begun = useRef(false);
  const startupSuperseded = useRef(false);
  const appliedRef = useRef<Applied | null>(null);
  const movingRef = useRef(false);
  const latest = useRef<Viewport | null>(null);
  const failedViewport = useRef<Viewport | null>(null);
  const filtersRef = useRef(filters);
  const savedRef = useRef(savedCenter);
  savedRef.current = savedCenter;

  const run = useCallback(async (request: Search, searchedViewport: Viewport, cursor?: string) => {
    const key = JSON.stringify([request, cursor]);
    if (requestRef.current?.key === key) return;
    requestRef.current?.controller.abort();
    const active = { controller: new AbortController(), key, viewport: searchedViewport, kind: request.kind };
    requestRef.current = active;
    setPending(cursor ? 'page' : 'search');
    setFailed(null);
    failedViewport.current = null;
    try {
      const response = await apiClient.post('/customer/lane-maps/search', { ...request, ...(cursor && { cursor }) },
        { signal: active.controller.signal });
      if (requestRef.current !== active) return;
      const results: Results = response.data;
      if (cursor && appliedRef.current) {
        const previous = appliedRef.current;
        const items = [...new Map([...previous.results.items, ...results.items].map(item => [item.id, item])).values()];
        appliedRef.current = { ...previous, results: { ...previous.results, items, nextCursor: results.nextCursor } };
      } else appliedRef.current = { request, viewport: searchedViewport, results };
      setApplied(appliedRef.current);
    } catch {
      if (requestRef.current !== active) return;
      failedViewport.current = searchedViewport;
      setFailed({ request, viewport: searchedViewport, cursor });
    } finally {
      if (requestRef.current === active) {
        requestRef.current = null;
        setPending(null);
      }
    }
  }, []);

  const moveAndSearch = (center: Point, kind: Search['kind'], zoom = initialZoom, bounds?: Bounds) => {
    startupSuperseded.current = true;
    intent.current = { kind, center };
    setList(false);
    setCamera({ center, zoom, bounds });
  };

  useEffect(() => {
    let cancelled = false;
    readLocation().then(point => {
      if (cancelled) return;
      setDevice(point);
      if (!startupSuperseded.current) moveAndSearch(point, 'discovery');
    }).catch(() => {
      if (!cancelled && !startupSuperseded.current) moveAndSearch(savedRef.current ?? fallback, 'discovery');
    });
    return () => { cancelled = true; requestRef.current?.controller.abort(); requestRef.current = null; };
  }, []);

  const onMoving = () => { movingRef.current = true; setMoving(true); };
  const onSettled = (value: Viewport) => {
    movingRef.current = false;
    latest.current = value;
    setCurrent(value);
    setMoving(false);
    if (!begun.current && !intent.current) return;
    const next = intent.current;
    if (next) {
      intent.current = null;
      begun.current = true;
      const request = searchFor(value, filtersRef.current, next.kind);
      if (next.kind === 'discovery' && next.center) request.center = next.center;
      void run(request, value);
    } else {
      const mode = viewportMode(value);
      const previous = requestRef.current?.viewport ?? failedViewport.current ?? appliedRef.current?.viewport;
      if (mode !== 'detailed' && (!previous || movedEnough(previous, value))) {
        void run(searchFor(value, filtersRef.current), value);
      }
    }
  };

  const changeFilters = (next: Filters) => {
    filtersRef.current = next;
    setFilters(next);
    if (list && appliedRef.current) {
      const previous = appliedRef.current;
      void run({ ...previous.request, ...next }, previous.viewport);
    } else if (latest.current && !movingRef.current && begun.current) {
      void run(searchFor(latest.current, next), latest.current);
    } else if (begun.current) intent.current = { kind: 'viewport' };
  };

  const recenter = async () => {
    setLocating(true);
    setNotice('');
    try {
      const point = await readLocation();
      setDevice(point);
      moveAndSearch(point, 'discovery');
    } catch {
      setNotice('Location unavailable. Search for a city or address to move the map.');
    } finally { setLocating(false); }
  };

  const findLocation = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!manual.trim()) return;
    setNotice('');
    try {
      const params = new URLSearchParams({ q: manual.trim(), format: 'json', limit: '5' });
      const response = await fetch(`https://nominatim.openstreetmap.org/search?${params}`);
      if (!response.ok) throw new Error();
      const rows = await response.json();
      setMatches(rows);
      if (!rows.length) setNotice('No matching locations.');
    } catch { setNotice('Could not look up that location. Try again.'); }
  };

  const comparison = failed?.viewport ?? applied?.viewport;
  const showSearch = begun.current && current && !moving && viewportMode(current) === 'detailed' &&
    comparison && movedEnough(comparison, current);
  const showSearching = pending === 'search' && (applied || requestRef.current?.kind === 'viewport');
  const expand = () => {
    if (!applied) return;
    const view = applied.viewport;
    if (extendsStreetSearch(view) && applied.request.kind === 'viewport') {
      void run(searchFor(view, filters, 'street-expansion'), view);
    } else {
      moveAndSearch(view.center, 'viewport', Math.max(0, view.zoom - 1));
    }
  };
  const results = applied?.results;

  return (
    <main className="w-full space-y-4 pb-16 text-[#2B1409]">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#EFE2D3] bg-[#FFFDFB] p-5">
        <h1 className="text-xl font-extrabold">Lane View Directory</h1>
        <Link to={laneMapPath} className={button}>Set My Business Location</Link>
      </header>
      <div className="flex flex-wrap gap-2">
        <form className="flex flex-wrap gap-2" onSubmit={event => { event.preventDefault(); changeFilters({ ...filters, keyword: keyword.trim() }); }}>
          <input className={button} aria-label="Search businesses" placeholder="Search businesses" value={keyword} maxLength={100} onChange={event => setKeyword(event.target.value)} />
          <button className={button}>Search</button>
        </form>
        <select className={button} aria-label="Category" value={filters.categories[0] ?? ''}
          onChange={event => changeFilters({ ...filters, categories: event.target.value ? [event.target.value] : [] })}>
          <option value="">All categories</option>
          {categories.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
        <button className={button} onClick={() => setList(!list)}>{list ? 'Map View' : 'View as List'}</button>
        <button className={button} onClick={recenter} disabled={locating}>{locating ? 'Locating…' : 'Current location'}</button>
        <form className="flex flex-wrap gap-2" onSubmit={findLocation}>
          <input className={button} aria-label="City or address" placeholder="City or address" value={manual} onChange={event => setManual(event.target.value)} />
          <button className={button}>Find location</button>
        </form>
      </div>
      {notice && <p role="status">{notice}</p>}
      {matches.length > 0 && <ul className="space-y-2">{matches.map(match => <li key={`${match.lat},${match.lon}`}>
        <button className={button} onClick={() => {
          moveAndSearch({ latitude: Number(match.lat), longitude: Number(match.lon) }, 'viewport');
          setMatches([]);
        }}>{match.display_name}</button>
      </li>)}</ul>}
      <section hidden={list} aria-label="Lane Map">
        <div className="relative isolate overflow-hidden rounded-2xl border border-[#EFE2D3]">
          <MapContainer center={[fallback.latitude, fallback.longitude]} zoom={initialZoom} minZoom={2} maxZoom={21} zoomControl={false}
            className="h-[45vh] min-h-[280px] w-full">
            <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" maxNativeZoom={19} maxZoom={21}
              attribution="&copy; OpenStreetMap contributors" />
            <CameraEvents visible={!list} command={camera} onMoving={onMoving} onSettled={onSettled} />
            {results?.pins.map(place => <CircleMarker key={place.id} center={[place.latitude, place.longitude]}
              radius={8} pathOptions={{ color: '#fff', fillColor: '#006b57', fillOpacity: 1 }}>
              <Popup>{place.businessName}<br />{place.address}</Popup>
            </CircleMarker>)}
            {results?.clusters.map(cluster => <CircleMarker key={cluster.id} center={[cluster.latitude, cluster.longitude]} radius={16}
              pathOptions={{ color: '#fff', fillColor: '#006b57', fillOpacity: 1 }}
              eventHandlers={{ click: () => moveAndSearch(cluster, 'viewport', Math.min(19, (current?.zoom ?? 9) + 3), cluster.bounds) }}>
              <Tooltip permanent direction="center" opacity={1}>{cluster.count}</Tooltip>
            </CircleMarker>)}
          </MapContainer>
          {(showSearch || showSearching) && <div className="absolute bottom-5 left-1/2 z-[500] -translate-x-1/2">
            <button className={button} disabled={pending === 'search' || !current} onClick={() => {
              if (latest.current && !movingRef.current) void run(searchFor(latest.current, filters), latest.current);
            }}>{pending === 'search' ? 'Searching…' : 'Search this area'}</button>
          </div>}
        </div>
      </section>
      {failed && <div role="alert">Could not load places. <button className={button} onClick={() => run(failed.request, failed.viewport, failed.cursor)}>Retry</button></div>}
      {!applied && !failed && <p role="status">Loading locations…</p>}
      {(current && viewportMode(current) === 'world' || results?.mode === 'world') && <p>Zoom in to discover places</p>}
      {results?.mode === 'regional' && <p>{results.clusters.length ? 'Select a cluster to zoom in.' : 'No places in this area'}</p>}
      {results?.mode === 'detailed' && <>
        {applied?.request.kind === 'street-expansion' && <p>Nearby results within 250 m</p>}
        {!results.items.length && <div className="flex items-center gap-3">
          <p>No places in this area</p><button className={button} onClick={expand} disabled={pending === 'search'}>Expand search</button>
        </div>}
        <ul className="grid gap-4 md:grid-cols-3">{results.items.map(place => <li key={place.id}
          className="rounded-2xl border border-[#EFE2D3] bg-[#FFFDFB] p-4">
          <h2 className="font-extrabold">{place.businessName}</h2>
          <p className="text-xs">{categories.find(([id]) => id === place.categoryKey)?.[1]} · {place.branchName}</p>
          <p className="mt-2 text-xs">{place.address}</p>
          {device && <p className="mt-2 text-xs">{(distanceMeters(device, place) / 1000).toFixed(1)} km away</p>}
          <Link className="mt-3 inline-flex text-xs font-bold hover:underline" to={`/discovery/business/${place.businessId}?branchId=${place.branchId}`}>Open storefront →</Link>
        </li>)}</ul>
        {results.nextCursor && applied && <button className={button} disabled={!!pending}
          onClick={() => run(applied.request, applied.viewport, results.nextCursor!)}>{pending === 'page' ? 'Loading…' : 'Load more'}</button>}
      </>}
    </main>
  );
}
