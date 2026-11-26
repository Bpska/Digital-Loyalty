import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiClient } from '@/shared/api/client';
import { safeErrorMessage } from '@/core/api/httpClient';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/shared/store/authStore';
import {
  MapPin,
  Satellite,
  Map as MapIcon,
  Layers,
  Crosshair,
  Search,
  Save,
  CheckCircle2,
  AlertCircle,
  Navigation,
  Building2,
  Loader2,
  ZoomIn,
  Eye,
} from 'lucide-react';

const DEFAULT_CENTER = [20.2961, 85.8245]; // Bhubaneswar default fallback
const BUILDING_ZOOM = 18;

const MAP_MODES = [
  {
    id: 'hybrid',
    label: 'Satellite + Labels',
    shortLabel: 'Hybrid',
    icon: Layers,
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    overlayUrl: 'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri',
    maxZoom: 19,
    maxNativeZoom: 18,
  },
  {
    id: 'satellite',
    label: 'Satellite View',
    shortLabel: 'Satellite',
    icon: Satellite,
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — World Imagery',
    maxZoom: 19,
    maxNativeZoom: 18,
  },
  {
    id: 'buildings',
    label: 'Buildings & Streets',
    shortLabel: 'Buildings',
    icon: Building2,
    url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© OpenStreetMap contributors',
    maxZoom: 19,
    maxNativeZoom: 19,
  },
  {
    id: 'clean',
    label: 'Clean Street Map',
    shortLabel: 'Street',
    icon: MapIcon,
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles © Esri — World Street Map',
    maxZoom: 19,
    maxNativeZoom: 18,
  },
];

function createBusinessPinIcon(label = 'Your Business') {
  const safeLabel = String(label).replace(/[<>&"]/g, '');
  return L.divIcon({
    className: 'heylane-custom-pin',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:#012a1d;color:#fff;font-family:sans-serif;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,0.32);border:2px solid #34d399;margin-bottom:4px;">
          ${safeLabel}
        </div>
        <div style="width:22px;height:22px;border-radius:999px;background:#059669;border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.4);"></div>
        <div style="width:3px;height:10px;background:#059669;border-radius:0 0 3px 3px;"></div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
    popupAnchor: [0, -46],
  });
}

function MapController({ center, zoom, onMapClick }) {
  const map = useMap();
  const prevTargetRef = useRef('');

  useEffect(() => {
    if (!center || center.length !== 2) return;
    const key = `${center[0].toFixed(6)},${center[1].toFixed(6)},${zoom}`;
    if (prevTargetRef.current !== key) {
      prevTargetRef.current = key;
      map.flyTo(center, zoom, { duration: 0.7 });
    }
  }, [center, zoom, map]);

  useMapEvents({
    click(e) {
      onMapClick?.(e.latlng.lat, e.latlng.lng);
    },
  });

  return null;
}

export function DiningBusinessPage() {
  const { businessId } = useParams();
  const [query] = useSearchParams();
  const branchId = query.get('branchId');
  const [menu, setMenu] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setMenu(null);
    setError('');
    apiClient
      .get(`/customer/dining/businesses/${businessId}/menu`, { params: branchId ? { branchId } : {} })
      .then((r) => active && setMenu(r.data ?? r))
      .catch((e) => active && setError(safeErrorMessage(e, 'Could not load storefront details')));
    return () => {
      active = false;
    };
  }, [businessId, branchId]);

  return (
    <main className="p-6 text-slate-900">
      <Link to="/lane-map" className="text-sm font-semibold text-emerald-700 hover:underline">
        ← Back to Lane Map
      </Link>
      {error && <p role="alert" className="mt-4 text-rose-600">{error}</p>}
      {!menu && !error && <p className="mt-4">Loading business…</p>}
      {menu && (
        <>
          <h1 className="my-4 text-2xl font-bold">{menu.businessName}</h1>
          <p className="text-sm text-slate-600">
            {menu.branchName} · {menu.address}
          </p>
          <p className="text-sm text-slate-500">{menu.phone}</p>
          {menu.items.length === 0 && <p className="mt-4 text-sm text-slate-500">No menu items published yet.</p>}
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {menu.items.map((i) => (
              <li key={i.id} className="rounded-xl border border-slate-200 bg-white p-4">
                <h2 className="font-bold">{i.name}</h2>
                <p className="text-xs text-slate-500">{i.category}</p>
                <p className="mt-1 font-semibold">
                  ₹{Number(i.price).toFixed(2)} {i.isAvailable ? '' : '· Unavailable'}
                </p>
              </li>
            ))}
          </ul>
        </>
      )}
    </main>
  );
}

export default function DiningDirectoryPage({ view = false }) {
  const { user } = useAuthStore();
  const { branches, activeBranchId, setActiveBranch, getActiveBranch, loadBranches } = useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [mapMode, setMapMode] = useState('hybrid');
  const [mapZoom, setMapZoom] = useState(BUILDING_ZOOM);
  const [pin, setPin] = useState({ latitude: '', longitude: '' });
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [mapCenter, setMapCenter] = useState(DEFAULT_CENTER);

  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [locating, setLocating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [rows, setRows] = useState([]);
  const [loadingRows, setLoadingRows] = useState(false);

  const flash = useCallback((type, message) => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  }, []);

  const businessName = user?.business?.name || activeBranch?.name || 'My Business';

  // Ensure branches are loaded from backend on mount
  useEffect(() => {
    loadBranches?.();
  }, [loadBranches]);

  // Sync pin and address from active branch
  useEffect(() => {
    if (!activeBranch) return;
    const rawLat = activeBranch.latitude;
    const rawLng = activeBranch.longitude;
    const lat = rawLat !== null && rawLat !== undefined && rawLat !== '' && Number.isFinite(Number(rawLat)) ? Number(rawLat) : null;
    const lng = rawLng !== null && rawLng !== undefined && rawLng !== '' && Number.isFinite(Number(rawLng)) ? Number(rawLng) : null;
    setAddressLine1(activeBranch.addressLine1 || '');
    setCity(activeBranch.city || '');
    if (lat !== null && lng !== null) {
      setPin({ latitude: String(lat), longitude: String(lng) });
      setMapCenter([lat, lng]);
      setMapZoom(BUILDING_ZOOM);
    } else {
      setPin({ latitude: '', longitude: '' });
    }
  }, [activeBranch?.id, activeBranch?.latitude, activeBranch?.longitude, activeBranch?.addressLine1, activeBranch?.city]);

  // Load published businesses when in Lane View mode
  useEffect(() => {
    if (!view) return;
    setLoadingRows(true);
    apiClient
      .get('/customer/nearby-branches')
      .then((response) => {
        const items = (response.data?.items ?? response.items ?? []).map((b) => ({
          id: b.id,
          branchId: b.branchId || b.id,
          businessId: b.businessId || b.id,
          name: b.businessName || b.name,
          branchName: b.branchName || b.name,
          businessType: (b.businessType || 'RETAIL').toUpperCase(),
          address: b.address || '',
          city: b.city || '',
          latitude: typeof b.latitude === 'number' ? b.latitude : null,
          longitude: typeof b.longitude === 'number' ? b.longitude : null,
        }));
        setRows(items);
      })
      .catch(() => {})
      .finally(() => setLoadingRows(false));
  }, [view]);

  const reverseGeocode = useCallback(async (lat, lng) => {
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`
      );
      const data = await res.json();
      if (data?.address) {
        const road = [data.address.house_number, data.address.road, data.address.suburb || data.address.neighbourhood]
          .filter(Boolean)
          .join(', ');
        const resolvedCity = data.address.city || data.address.town || data.address.village || data.address.state_district || '';
        if (road) setAddressLine1(road);
        if (resolvedCity) setCity(resolvedCity);
      }
    } catch {
      // Ignore reverse geocode failures silently
    }
  }, []);

  const placePin = useCallback(
    (lat, lng, zoom = BUILDING_ZOOM, shouldGeocode = true) => {
      const roundedLat = Number(lat.toFixed(6));
      const roundedLng = Number(lng.toFixed(6));
      setPin({ latitude: String(roundedLat), longitude: String(roundedLng) });
      setMapCenter([roundedLat, roundedLng]);
      setMapZoom(zoom);
      if (shouldGeocode) {
        reverseGeocode(roundedLat, roundedLng);
      }
    },
    [reverseGeocode]
  );

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      flash('error', 'Geolocation is not supported by your browser.');
      return;
    }
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        placePin(pos.coords.latitude, pos.coords.longitude, BUILDING_ZOOM, true);
        setLocating(false);
        flash('success', 'Pin moved to your current GPS location. Click Save to confirm.');
      },
      () => {
        setLocating(false);
        flash('error', 'Could not access GPS location. Please allow location permission or click on the map.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleSearchAddress = async (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    setSearchResults([]);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=5&addressdetails=1`
      );
      const data = await res.json();
      setSearchResults(Array.isArray(data) ? data : []);
      if (!data || data.length === 0) {
        flash('error', 'No matching places found. Try adding your city or landmark.');
      }
    } catch {
      flash('error', 'Location search failed. Check your internet connection.');
    } finally {
      setSearching(false);
    }
  };

  const handleSelectSearchResult = (item) => {
    const lat = Number(item.lat);
    const lng = Number(item.lon);
    setSearchResults([]);
    setSearchQuery(item.display_name);
    placePin(lat, lng, BUILDING_ZOOM, true);
  };

  const handleSaveLocation = async (e) => {
    e.preventDefault();
    if (!activeBranch?.id) {
      flash('error', 'No active branch found.');
      return;
    }
    const lat = Number(pin.latitude);
    const lng = Number(pin.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || pin.latitude === '' || pin.longitude === '') {
      flash('error', 'Click on the map or use GPS to place your business pin first.');
      return;
    }
    setSaving(true);
    try {
      await apiClient.patch(`/branches/${activeBranch.id}`, {
        latitude: lat,
        longitude: lng,
        addressLine1: addressLine1.trim() || undefined,
        city: city.trim() || undefined,
      });
      await loadBranches?.();
      flash('success', `Saved location for ${activeBranch.name}.`);
    } catch (err) {
      flash('error', safeErrorMessage(err, 'Could not save business location.'));
    } finally {
      setSaving(false);
    }
  };

  const activeMode = MAP_MODES.find((m) => m.id === mapMode) || MAP_MODES[0];
  const hasValidPin =
    pin.latitude !== '' &&
    pin.longitude !== '' &&
    Number.isFinite(Number(pin.latitude)) &&
    Number.isFinite(Number(pin.longitude));

  const customIcon = useMemo(() => createBusinessPinIcon(businessName), [businessName]);

  if (view) {
    return (
      <main className="max-w-6xl mx-auto w-full space-y-5 pb-16">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-white border border-slate-200/80 p-5 shadow-xs">
          <div>
            <h1 className="text-xl font-black text-slate-900">Lane View Directory</h1>
            <p className="text-xs text-slate-500 mt-0.5">Published business locations using saved branch coordinates.</p>
          </div>
          <Link
            to="/lane-map"
            className="h-9 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 self-start"
          >
            <MapPin className="w-3.5 h-3.5" />
            Set My Business Location
          </Link>
        </div>

        {loadingRows ? (
          <p className="text-sm text-slate-500">Loading locations…</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-3">
            {rows.map((b) => (
              <li key={b.id} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
                <h2 className="font-bold text-slate-900">{b.name}</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {b.businessType} · {b.branchName}
                </p>
                <p className="text-xs text-slate-600 mt-2">{b.address || b.city || 'Address not set'}</p>
                <Link
                  to={`/discovery/business/${b.businessId}?branchId=${b.branchId}`}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline"
                >
                  Open storefront
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    );
  }

  return (
    <main className="cafe-discovery-page max-w-7xl mx-auto w-full space-y-5 pb-16">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border text-sm font-semibold flex items-center gap-2 ${
            toast.type === 'error' ? 'bg-rose-50 border-rose-200 text-rose-800' : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl font-black text-slate-900">Business Location on Lane Map</h1>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${
                  hasValidPin
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {hasValidPin ? 'Pin Set' : 'Pin Not Set'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Pin your exact building & entrance just like Google Business Profile. Switch between Satellite, Hybrid, and Street Building views.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {branches.length > 1 && (
            <select
              aria-label="Select branch"
              value={activeBranchId || ''}
              onChange={(e) => setActiveBranch(e.target.value)}
              className="h-9 px-3 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700"
            >
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
          )}
          <Link
            to="/lane-view"
            className="h-9 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5"
          >
            <Eye className="w-3.5 h-3.5" />
            Lane View
          </Link>
        </div>
      </div>

      {/* Main Grid: Interactive Map (8 cols) + Location Controls (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Map Column */}
        <div className="lg:col-span-8 space-y-3">
          {/* Search + Map Mode Bar */}
          <div className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-3 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <form onSubmit={handleSearchAddress} className="flex-1 flex gap-2 relative">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search street, building, landmark or city..."
                    className="w-full h-9 pl-9 pr-3 rounded-lg border border-slate-300 text-xs text-slate-900 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 disabled:opacity-60"
                >
                  {searching ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
                  Find
                </button>
              </form>

              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-60"
              >
                {locating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Crosshair className="w-3.5 h-3.5" />}
                Use My Location
              </button>
            </div>

            {searchResults.length > 0 && (
              <ul className="rounded-xl border border-slate-200 bg-slate-50 divide-y divide-slate-200/80 overflow-hidden">
                {searchResults.map((r) => (
                  <li key={r.place_id}>
                    <button
                      type="button"
                      onClick={() => handleSelectSearchResult(r)}
                      className="w-full text-left px-3 py-2 text-xs text-slate-700 hover:bg-emerald-50 hover:text-emerald-900 flex items-center gap-2"
                    >
                      <MapPin className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      <span className="truncate">{r.display_name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Map Mode Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                {MAP_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = mapMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setMapMode(mode.id)}
                      className={`h-8 px-3 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 border transition-colors ${
                        active
                          ? 'bg-[#012a1d] text-white border-[#012a1d]'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                      <span>{mode.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => {
                  if (hasValidPin) {
                    setMapCenter([Number(pin.latitude), Number(pin.longitude)]);
                    setMapZoom(19);
                  } else {
                    setMapZoom(BUILDING_ZOOM);
                  }
                }}
                className="h-8 px-2.5 rounded-lg text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 inline-flex items-center gap-1"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                Building Zoom
              </button>
            </div>
          </div>

          {/* Interactive Map */}
          <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-sm bg-slate-100 relative">
            <MapContainer
              center={mapCenter}
              zoom={mapZoom}
              maxZoom={19}
              style={{ height: 500, width: '100%' }}
            >
              <MapController
                center={mapCenter}
                zoom={mapZoom}
                onMapClick={(lat, lng) => placePin(lat, lng, Math.max(mapZoom, BUILDING_ZOOM), true)}
              />
              <TileLayer
                key={`base-${activeMode.id}`}
                attribution={activeMode.attribution}
                url={activeMode.url}
                maxZoom={activeMode.maxZoom}
                maxNativeZoom={activeMode.maxNativeZoom}
              />
              {activeMode.overlayUrl && (
                <TileLayer
                  key={`overlay-${activeMode.id}`}
                  url={activeMode.overlayUrl}
                  maxZoom={activeMode.maxZoom}
                  maxNativeZoom={activeMode.maxNativeZoom}
                />
              )}
              {hasValidPin && (
                <Marker
                  position={[Number(pin.latitude), Number(pin.longitude)]}
                  icon={customIcon}
                  draggable
                  eventHandlers={{
                    dragend: (e) => {
                      const pos = e.target.getLatLng();
                      placePin(pos.lat, pos.lng, mapZoom, true);
                    },
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1">
                      <p className="font-bold text-slate-900">{businessName}</p>
                      <p className="text-slate-600">{activeBranch?.name || 'Main Branch'}</p>
                      <p className="font-mono text-[11px] text-slate-500">
                        {pin.latitude}, {pin.longitude}
                      </p>
                      <p className="text-[11px] text-emerald-700 font-semibold">Drag pin or click map to adjust</p>
                    </div>
                  </Popup>
                </Marker>
              )}
            </MapContainer>

            <div className="bg-slate-900/90 text-white px-4 py-2 text-[11px] flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5">
                <Navigation className="w-3.5 h-3.5 text-emerald-400" />
                Click anywhere on a building block or drag the pin to set your exact storefront location.
              </span>
              <span className="font-mono text-emerald-300 shrink-0">
                {hasValidPin ? `${pin.latitude}, ${pin.longitude}` : 'No pin placed'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Location Form */}
        <div className="lg:col-span-4">
          <form onSubmit={handleSaveLocation} className="rounded-2xl bg-white border border-slate-200/80 shadow-xs p-5 space-y-4 sticky top-28">
            <div className="pb-3 border-b border-slate-100">
              <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">Google-Style Location Pin</p>
              <h2 className="text-base font-black text-slate-900 mt-0.5">
                {activeBranch?.name || 'Main Branch'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Used for Lane Map discovery, customer directions, and QR check-in radius.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-semibold text-slate-700 mb-1">Latitude</span>
                <input
                  aria-label="Latitude"
                  required
                  type="number"
                  step="any"
                  min="-90"
                  max="90"
                  value={pin.latitude}
                  onChange={(e) => setPin((p) => ({ ...p, latitude: e.target.value }))}
                  placeholder="20.296059"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-semibold text-slate-700 mb-1">Longitude</span>
                <input
                  aria-label="Longitude"
                  required
                  type="number"
                  step="any"
                  min="-180"
                  max="180"
                  value={pin.longitude}
                  onChange={(e) => setPin((p) => ({ ...p, longitude: e.target.value }))}
                  placeholder="85.824539"
                  className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">Building / Street Address</span>
              <input
                type="text"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="e.g. Plot 42, MG Road"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-semibold text-slate-700 mb-1">City / Locality</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bengaluru"
                className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-600"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              className="w-full h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-2 shadow-sm disabled:opacity-60"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              <span>{saving ? 'Saving Location…' : 'Save Business Location'}</span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
