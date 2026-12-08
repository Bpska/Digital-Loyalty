import React, { useEffect, useRef, useState } from 'react';
import { MapPin, Search, LocateFixed, Loader2 } from 'lucide-react';

let mapsPromise;
function loadMaps() {
  if (window.google?.maps?.importLibrary) return Promise.resolve(window.google.maps);
  if (!mapsPromise) mapsPromise = new Promise((resolve, reject) => {
    const key = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
    if (!key) return reject(new Error('Google Maps is not configured. Add VITE_GOOGLE_MAPS_API_KEY and restart the frontend.'));
    const script = document.createElement('script');
    const callback = '__businessMapsReady';
    let timer;
    const fail = () => {
      clearTimeout(timer);
      delete window[callback];
      script.remove();
      reject(new Error('Google Maps could not load. Check the connection and Maps JavaScript API access.'));
    };
    window[callback] = () => { clearTimeout(timer); delete window[callback]; resolve(window.google.maps); };
    script.src = `https://maps.googleapis.com/maps/api/js?key=${encodeURIComponent(key)}&loading=async&callback=${callback}&v=weekly`;
    script.async = true;
    script.onerror = fail;
    const previousAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      previousAuthFailure?.();
      window.dispatchEvent(new Event('business-maps-auth-error'));
    };
    timer = setTimeout(fail, 20000);
    document.head.appendChild(script);
  }).catch((error) => { mapsPromise = null; throw error; });
  return mapsPromise;
}

export function validCoordinates(latitude, longitude) {
  return latitude !== '' && longitude !== '' && latitude != null && longitude != null
    && Number.isFinite(Number(latitude)) && Math.abs(Number(latitude)) <= 90
    && Number.isFinite(Number(longitude)) && Math.abs(Number(longitude)) <= 180;
}

export default function BusinessLocationPicker({ latitude, longitude, address, onChange }) {
  const container = useRef(null);
  const instances = useRef(null);
  const change = useRef(onChange);
  const initial = useRef({ latitude, longitude });
  const sequence = useRef(0);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState(address || '');
  const [resolvedName, setResolvedName] = useState(address || '');
  const [busy, setBusy] = useState(false);
  change.current = onChange;

  useEffect(() => {
    let cancelled = false;
    const listeners = [];
    const authFailure = () => setError('Google Maps rejected this API key. Enable Maps JavaScript API, billing, and access for this website in Google Cloud.');
    window.addEventListener('business-maps-auth-error', authFailure);
    loadMaps().then(async (maps) => {
      const [{ Map }, { AdvancedMarkerElement }, { Geocoder }] = await Promise.all([
        maps.importLibrary('maps'), maps.importLibrary('marker'), maps.importLibrary('geocoding'),
      ]);
      if (cancelled) return;
      const hasPosition = validCoordinates(initial.current.latitude, initial.current.longitude);
      const position = hasPosition ? { lat: Number(initial.current.latitude), lng: Number(initial.current.longitude) } : { lat: 20.2961, lng: 85.8245 };
      const map = new Map(container.current, { center: position, zoom: hasPosition ? 17 : 5, mapId: import.meta.env.VITE_GOOGLE_MAPS_MAP_ID || 'DEMO_MAP_ID', streetViewControl: false, mapTypeControl: false, gestureHandling: 'cooperative' });
      const marker = new AdvancedMarkerElement({ map, position: hasPosition ? position : null, gmpDraggable: true, title: 'Drag to the exact business entrance' });
      const geocoder = new Geocoder();
      const select = async (point, includeAddress = true) => {
        const request = ++sequence.current;
        marker.position = point;
        map.panTo(point);
        change.current({ latitude: String(point.lat), longitude: String(point.lng) });
        if (!includeAddress) return;
        try {
          const result = await geocoder.geocode({ location: point });
          if (cancelled || request !== sequence.current) return;
          const topResult = result.results?.[0];
          const components = topResult?.address_components || [];
          const part = (type) => components.find((item) => item.types.includes(type))?.long_name || '';
          const formatted = topResult?.formatted_address || '';
          if (formatted) {
            setResolvedName(formatted);
            setQuery(formatted);
          }
          // Keep the unit/address line 2 while resolving the Google-registered location name, street, and city.
          const fields = {
            addressLine1:
              part('point_of_interest') ||
              part('establishment') ||
              [part('street_number'), part('route')].filter(Boolean).join(' ') ||
              part('premise') ||
              part('sublocality_level_2') ||
              part('sublocality_level_1') ||
              formatted.split(',')[0]?.trim() ||
              '',
            city: part('locality') || part('postal_town') || part('administrative_area_level_2'),
            state: part('administrative_area_level_1'),
            postalCode: part('postal_code'),
          };
          change.current(Object.fromEntries(Object.entries(fields).filter(([, value]) => value)));
        } catch { /* Selecting the pin still works when geocoding is unavailable. */ }
      };
      instances.current = { map, marker, geocoder, select };
      listeners.push(map.addListener('click', (event) => { if (event.latLng) select(event.latLng.toJSON()); }));
      listeners.push(marker.addListener('dragend', () => {
        const point = marker.position;
        select({ lat: typeof point.lat === 'function' ? point.lat() : point.lat, lng: typeof point.lng === 'function' ? point.lng() : point.lng });
      }));
      setReady(true);
    }).catch((err) => { if (!cancelled) setError(err.message); });
    return () => { cancelled = true; sequence.current++; window.removeEventListener('business-maps-auth-error', authFailure); listeners.forEach((listener) => listener.remove()); if (instances.current) instances.current.marker.map = null; instances.current = null; };
  }, []);

  useEffect(() => {
    if (!ready || !instances.current || !validCoordinates(latitude, longitude)) return;
    const point = { lat: Number(latitude), lng: Number(longitude) };
    instances.current.marker.position = point;
    instances.current.map.panTo(point);
  }, [ready, latitude, longitude]);

  const search = async () => {
    if (!query.trim() || !instances.current) return;
    setBusy(true); setError('');
    try {
      const result = await instances.current.geocoder.geocode({ address: query.trim() });
      const point = result.results?.[0]?.geometry.location;
      if (!point) throw new Error('No matching place found. Try a more specific address.');
      instances.current.map.setZoom(17);
      await instances.current.select(point.toJSON());
    } catch { setError('Could not find this address. Try another address or select directly on the map.'); }
    finally { setBusy(false); }
  };
  const locate = () => {
    if (!navigator.geolocation) { setError('Location is unavailable in this browser. Search or click the map.'); return; }
    setBusy(true); setError('');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (instances.current) { instances.current.map.setZoom(18); instances.current.select({ lat: coords.latitude, lng: coords.longitude }); }
      setBusy(false);
    }, () => { setBusy(false); setError('Could not access your location. Allow location access or select on the map.'); }, { enableHighAccuracy: true, timeout: 10000 });
  };

  return <div className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-3 sm:p-4">
    <div className="flex items-center gap-2 text-sm font-semibold text-slate-800"><MapPin className="h-4 w-4 text-emerald-600" /> Exact business location</div>
    <p className="text-sm text-slate-500">Search your address, then click the map or drag the pin to your entrance.</p>
    <div className="flex flex-wrap gap-2">
      <input aria-label="Search business address" className="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 px-3 text-sm" value={query} onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); search(); } }} placeholder="Search a place or address" />
      <button type="button" disabled={!ready || busy} onClick={search} className="inline-flex h-10 items-center gap-2 rounded-lg bg-emerald-700 px-3 text-sm font-semibold text-white disabled:opacity-50"><Search className="h-4 w-4" /> Search</button>
      <button type="button" aria-label="Use my current location" title="Use my current location" disabled={!ready || busy} onClick={locate} className="rounded-lg border border-slate-200 bg-white px-3 disabled:opacity-50"><LocateFixed className="h-4 w-4" /></button>
    </div>
    <div className="relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
      <div ref={container} className="h-80 w-full" aria-label="Select exact business location on Google Maps" />
      {!ready && !error && <div className="absolute inset-0 flex items-center justify-center gap-2 text-sm"><Loader2 className="h-4 w-4 animate-spin" /> Loading Google Maps…</div>}
    </div>
    {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
    <p className="text-sm text-slate-500">
      {validCoordinates(latitude, longitude)
        ? `${resolvedName ? `${resolvedName} · ` : ''}Pin: ${Number(latitude).toFixed(6)}, ${Number(longitude).toFixed(6)}. Save Changes to publish.`
        : 'Select a location to place your business pin.'}
    </p>
  </div>;
}
