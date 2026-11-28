import React, { useEffect, useState, useRef, useMemo, useCallback } from 'react';
import { Link, useParams, useSearchParams, useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { apiClient } from '@/shared/api/client';
import httpClient, { safeErrorMessage } from '@/core/api/httpClient';
import { useMockSessionStore } from '@/shared/store/mockSessionStore';
import { useAuthStore } from '@/store/authStore';
import { useCafeThemeStore } from '@/shared/store/cafeThemeStore';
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
    overlayUrl:
      'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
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

function createBusinessPinIcon(
  label = 'Your Business',
  accentBg = '#111111',
  accentText = '#FFFFFF',
) {
  const safeLabel = String(label).replace(/[<>&"]/g, '');
  const safeBg = String(accentBg || '#111111').replace(/[^#a-zA-Z0-9(),.%-\s]/g, '');
  const safeFg = String(accentText || '#FFFFFF').replace(/[^#a-zA-Z0-9(),.%-\s]/g, '');
  return L.divIcon({
    className: 'heylane-custom-pin',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;transform:translate(-50%,-100%);">
        <div style="background:${safeBg};color:${safeFg};font-family:sans-serif;font-size:11px;font-weight:700;padding:4px 10px;border-radius:999px;white-space:nowrap;box-shadow:0 6px 18px rgba(0,0,0,0.32);border:2px solid #ffffff;margin-bottom:4px;">
          ${safeLabel}
        </div>
        <div style="width:22px;height:22px;border-radius:999px;background:${safeBg};border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,0.4);"></div>
        <div style="width:3px;height:10px;background:${safeBg};border-radius:0 0 3px 3px;"></div>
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
      .get(`/customer/dining/businesses/${businessId}/menu`, {
        params: branchId ? { branchId } : {},
      })
      .then((r) => active && setMenu(r.data ?? r))
      .catch((e) => active && setError(safeErrorMessage(e, 'Could not load storefront details')));
    return () => {
      active = false;
    };
  }, [businessId, branchId]);

  return (
    <main className="p-6 text-[#2B1409]">
      <Link
        to="/lane-map"
        style={{ color: 'var(--cafe-accent, #111111)' }}
        className="text-sm font-bold hover:underline"
      >
        ← Back to Lane Map
      </Link>
      {error && (
        <p role="alert" className="mt-4 text-rose-600">
          {error}
        </p>
      )}
      {!menu && !error && <p className="mt-4">Loading business…</p>}
      {menu && (
        <>
          <h1 className="my-4 text-2xl font-extrabold">{menu.businessName}</h1>
          <p className="text-sm text-[#6F5444]">
            {menu.branchName} · {menu.address}
          </p>
          <p className="text-sm text-[#7D6252]">{menu.phone}</p>
          {menu.items.length === 0 && (
            <p className="mt-4 text-sm text-[#7D6252]">No items published yet.</p>
          )}
          <ul className="mt-4 grid gap-3 md:grid-cols-3">
            {menu.items.map((i) => (
              <li
                key={i.id}
                className="rounded-2xl border border-[#EFE2D3] bg-[#FFFDFB] p-4 shadow-2xs"
              >
                <h2 className="font-bold text-[#2B1409]">{i.name}</h2>
                <p className="text-xs text-[#7D6252]">{i.category}</p>
                <p className="mt-1 font-extrabold text-[#2B1409]">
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
  const { pathname } = useLocation();
  const { user } = useAuthStore();
  const cafeTheme = useCafeThemeStore((s) => s.theme);
  const { branches, activeBranchId, setActiveBranch, getActiveBranch, loadBranches } =
    useMockSessionStore();
  const activeBranch = getActiveBranch();

  const [liveTenantName, setLiveTenantName] = useState('');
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

  useEffect(() => {
    const isPreview =
      typeof window !== 'undefined' && window.location.search.includes('themePreview=1');
    if (isPreview) return;
    loadBranches?.();
    const token = typeof window !== 'undefined' ? localStorage.getItem('accessToken') : null;
    if (!token || token.startsWith('mock-')) return;
    httpClient
      .get('/tenancy/current')
      .then((res) => {
        const t = res?.data || res;
        if (t?.name) setLiveTenantName(t.name);
      })
      .catch(() => {});
  }, [loadBranches]);

  const businessName = useMemo(() => {
    const nonGenericBranch =
      activeBranch?.name &&
      !['main branch', 'primary branch', 'default branch'].includes(
        String(activeBranch.name).trim().toLowerCase(),
      )
        ? activeBranch.name
        : '';
    return (
      activeBranch?.metadata?.storefrontName?.trim() ||
      liveTenantName?.trim() ||
      user?.business?.name?.trim() ||
      user?.memberships?.[0]?.business?.name?.trim() ||
      nonGenericBranch ||
      (pathname.startsWith('/salon') ? 'My Salon & Spa' : 'My Business')
    );
  }, [activeBranch, liveTenantName, user, pathname]);

  // Sync pin and address from active branch
  useEffect(() => {
    if (!activeBranch) return;
    const rawLat = activeBranch.latitude;
    const rawLng = activeBranch.longitude;
    const lat =
      rawLat !== null && rawLat !== undefined && rawLat !== '' && Number.isFinite(Number(rawLat))
        ? Number(rawLat)
        : null;
    const lng =
      rawLng !== null && rawLng !== undefined && rawLng !== '' && Number.isFinite(Number(rawLng))
        ? Number(rawLng)
        : null;
    setAddressLine1(activeBranch.addressLine1 || '');
    setCity(activeBranch.city || '');
    if (lat !== null && lng !== null) {
      setPin({ latitude: String(lat), longitude: String(lng) });
      setMapCenter([lat, lng]);
      setMapZoom(BUILDING_ZOOM);
    } else {
      setPin({ latitude: '', longitude: '' });
    }
  }, [
    activeBranch?.id,
    activeBranch?.latitude,
    activeBranch?.longitude,
    activeBranch?.addressLine1,
    activeBranch?.city,
  ]);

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
        `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json`,
      );
      const data = await res.json();
      if (data?.address) {
        const road = [
          data.address.house_number,
          data.address.road,
          data.address.suburb || data.address.neighbourhood,
        ]
          .filter(Boolean)
          .join(', ');
        const resolvedCity =
          data.address.city ||
          data.address.town ||
          data.address.village ||
          data.address.state_district ||
          '';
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
    [reverseGeocode],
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
        flash(
          'error',
          'Could not access GPS location. Please allow location permission or click on the map.',
        );
      },
      { enableHighAccuracy: true, timeout: 10000 },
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
        `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(
          q,
        )}&format=json&limit=5&addressdetails=1`,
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
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      pin.latitude === '' ||
      pin.longitude === ''
    ) {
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
      flash('success', `Saved location for ${businessName}.`);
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

  const customIcon = useMemo(
    () =>
      createBusinessPinIcon(
        businessName,
        cafeTheme?.accentColor || '#111111',
        cafeTheme?.accentTextColor || '#FFFFFF',
      ),
    [businessName, cafeTheme?.accentColor, cafeTheme?.accentTextColor],
  );

  const laneMapPath = pathname.startsWith('/salon')
    ? '/salon/lane-map'
    : pathname.startsWith('/hotel')
    ? '/hotel/lane-map'
    : pathname.startsWith('/kirana')
    ? '/kirana/lane-map'
    : '/lane-map';

  if (view) {
    return (
      <main className="w-full space-y-5 pb-16 text-[#2B1409]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] p-5 shadow-2xs">
          <div>
            <h1 className="text-xl font-extrabold text-[#2B1409]">Lane View Directory</h1>
            <p className="text-xs text-[#6F5444] mt-0.5">
              Published business locations using saved branch coordinates.
            </p>
          </div>
          <Link
            to={laneMapPath}
            style={{
              backgroundColor: 'var(--cafe-accent, #111111)',
              color: 'var(--cafe-accent-text, #FFFFFF)',
            }}
            className="h-9 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 self-start shadow-2xs hover:opacity-95 transition-opacity"
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Set My Business Location</span>
          </Link>
        </div>

        {loadingRows ? (
          <p className="text-sm text-[#6F5444]">Loading locations…</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-3">
            {rows.map((b) => (
              <li
                key={b.id}
                className="rounded-2xl border border-[#EFE2D3] bg-[#FFFDFB] p-4 shadow-2xs"
              >
                <h2 className="font-extrabold text-[#2B1409]">{b.name}</h2>
                <p className="text-xs text-[#7D6252] mt-0.5">
                  {b.businessType} · {b.branchName}
                </p>
                <p className="text-xs text-[#6F5444] mt-2">
                  {b.address || b.city || 'Address not set'}
                </p>
                <Link
                  to={`/discovery/business/${b.businessId}?branchId=${b.branchId}`}
                  style={{ color: 'var(--cafe-accent, #111111)' }}
                  className="mt-3 inline-flex items-center gap-1 text-xs font-bold hover:underline"
                >
                  Open storefront →
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    );
  }

  return (
    <main className="w-full space-y-4 pb-14 text-[#2B1409]">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-4 py-3 rounded-xl shadow-2xl border text-xs font-bold flex items-center gap-2 ${
            toast.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          {toast.type === 'error' ? (
            <AlertCircle className="w-4 h-4 shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* ── Header Card (Matches Unified Owner Panel Style) ── */}
      <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-[0_4px_18px_rgba(74,35,15,0.04)] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#FFF3E6] border border-[#F5D8BC] text-[#C25216] flex items-center justify-center shrink-0">
            <MapPin className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#2B1409] tracking-tight">
                Business Location on Lane Map
              </h1>
              <span
                className={`text-[11px] font-extrabold px-2.5 py-0.5 rounded-full border ${
                  hasValidPin
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}
              >
                {hasValidPin ? 'Pin Set' : 'Pin Not Set'}
              </span>
            </div>
            <p className="text-xs text-[#6F5444] mt-0.5">
              Pin your exact building & entrance just like Google Business Profile. Switch between
              Satellite, Hybrid, and Street Building views.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {branches.length > 1 && (
            <select
              aria-label="Select branch"
              value={activeBranchId || ''}
              onChange={(e) => setActiveBranch(e.target.value)}
              className="h-9 px-3 rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] text-xs font-bold text-[#2B1409] cursor-pointer"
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
            className="h-9 px-3.5 rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] hover:bg-[#FFF3E6] text-xs font-bold text-[#2B1409] inline-flex items-center gap-1.5 transition-colors"
          >
            <Eye className="w-3.5 h-3.5 text-[#C25216]" />
            <span>Lane View</span>
          </Link>
        </div>
      </div>

      {/* ── Main Grid: Interactive Map (8 cols) + Location Controls (4 cols) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Map Column */}
        <div className="lg:col-span-8 space-y-3.5">
          {/* Search + Map Mode Bar */}
          <div className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-[0_4px_18px_rgba(74,35,15,0.04)] p-3.5 space-y-3">
            <div className="flex flex-col sm:flex-row gap-2">
              <form onSubmit={handleSearchAddress} className="flex-1 flex gap-2 relative">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#8C6D5B] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search street, building, landmark or city..."
                    className="w-full h-9 pl-9 pr-3 rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] text-xs text-[#2B1409] placeholder-[#9C8171] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searching}
                  style={{
                    backgroundColor: 'var(--cafe-accent, #111111)',
                    color: 'var(--cafe-accent-text, #FFFFFF)',
                  }}
                  className="h-9 px-4 rounded-xl text-xs font-extrabold inline-flex items-center gap-1.5 shrink-0 hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
                >
                  {searching ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Search className="w-3.5 h-3.5" />
                  )}
                  <span>Find</span>
                </button>
              </form>

              <button
                type="button"
                onClick={handleUseCurrentLocation}
                disabled={locating}
                style={{
                  backgroundColor: 'var(--cafe-accent, #111111)',
                  color: 'var(--cafe-accent-text, #FFFFFF)',
                }}
                className="h-9 px-3.5 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-1.5 shrink-0 hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer shadow-2xs"
              >
                {locating ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Crosshair className="w-3.5 h-3.5" />
                )}
                <span>Use My Location</span>
              </button>
            </div>

            {searchResults.length > 0 && (
              <ul className="rounded-xl border border-[#EFE2D3] bg-[#FAF4EC] divide-y divide-[#EFE2D3] overflow-hidden">
                {searchResults.map((r) => (
                  <li key={r.place_id}>
                    <button
                      type="button"
                      onClick={() => handleSelectSearchResult(r)}
                      className="w-full text-left px-3 py-2 text-xs text-[#2B1409] hover:bg-[#FFF3E6] flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#C25216] shrink-0" />
                      <span className="truncate">{r.display_name}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}

            {/* Map Mode Switcher + Building Zoom */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F2E6DA]">
              <div className="flex flex-wrap items-center gap-1.5">
                {MAP_MODES.map((mode) => {
                  const Icon = mode.icon;
                  const active = mapMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() => setMapMode(mode.id)}
                      style={
                        active
                          ? {
                              backgroundColor: 'var(--cafe-accent, #111111)',
                              color: 'var(--cafe-accent-text, #FFFFFF)',
                              borderColor: 'var(--cafe-accent, #111111)',
                            }
                          : undefined
                      }
                      className={`h-8 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 border transition-colors cursor-pointer ${
                        active
                          ? 'shadow-2xs'
                          : 'bg-[#FAF4EC] text-[#3B1A0B] border-[#E8D7C6] hover:bg-[#FFF3E6]'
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
                style={{
                  backgroundColor:
                    'color-mix(in srgb, var(--cafe-accent, #111111) 10%, var(--cafe-section-bg, #FFFFFF))',
                  borderColor:
                    'color-mix(in srgb, var(--cafe-accent, #111111) 28%, var(--cafe-border, #E4E4E7))',
                  color: 'var(--cafe-accent, #111111)',
                }}
                className="h-8 px-3 rounded-xl text-[11px] font-extrabold border hover:opacity-90 inline-flex items-center gap-1 transition-opacity cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
                <span>Building Zoom</span>
              </button>
            </div>
          </div>

          {/* Interactive Map */}
          <div className="rounded-2xl overflow-hidden border border-[#EFE2D3] shadow-sm bg-[#FAF4EC] relative">
            <MapContainer
              center={mapCenter}
              zoom={mapZoom}
              maxZoom={19}
              style={{ height: 500, width: '100%' }}
            >
              <MapController
                center={mapCenter}
                zoom={mapZoom}
                onMapClick={(lat, lng) =>
                  placePin(lat, lng, Math.max(mapZoom, BUILDING_ZOOM), true)
                }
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
                      <p className="font-mono text-[11px] text-slate-500">
                        {pin.latitude}, {pin.longitude}
                      </p>
                      <p
                        style={{ color: 'var(--cafe-accent, #111111)' }}
                        className="text-[11px] font-bold"
                      >
                        Drag pin or click map to adjust
                      </p>
                    </div>
                  </Popup>
                </Marker>
              )}
            </MapContainer>

            <div
              style={{
                backgroundColor: 'var(--cafe-dark-card-bg, #0D0D0D)',
                color: 'var(--cafe-dark-card-text, #FFFFFF)',
              }}
              className="px-4 py-2.5 text-[11px] flex items-center justify-between gap-2"
            >
              <span className="flex items-center gap-1.5 opacity-90">
                <Navigation className="w-3.5 h-3.5 shrink-0" />
                <span>
                  Click anywhere on a building block or drag the pin to set your exact storefront
                  location.
                </span>
              </span>
              <span className="font-mono font-bold shrink-0">
                {hasValidPin ? `${pin.latitude}, ${pin.longitude}` : 'No pin placed'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Location Form */}
        <div className="lg:col-span-4">
          <form
            onSubmit={handleSaveLocation}
            className="rounded-2xl bg-[#FFFDFB] border border-[#EFE2D3] shadow-[0_4px_18px_rgba(74,35,15,0.04)] p-5 space-y-4 sticky top-24"
          >
            <div className="pb-3 border-b border-[#F2E6DA]">
              <p
                style={{ color: 'var(--cafe-accent, #111111)' }}
                className="text-[11px] font-extrabold uppercase tracking-wider"
              >
                Google-Style Location Pin
              </p>
              <h2 className="text-base font-extrabold text-[#2B1409] mt-0.5">{businessName}</h2>
              <p className="text-xs text-[#6F5444] mt-0.5">
                Used for Lane Map discovery, customer directions, and QR check-in radius.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <label className="block">
                <span className="block text-xs font-bold text-[#3B1A0B] mb-1">Latitude</span>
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
                  className="w-full h-9 px-3 rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] text-xs font-mono text-[#2B1409] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="block text-xs font-bold text-[#3B1A0B] mb-1">Longitude</span>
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
                  className="w-full h-9 px-3 rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] text-xs font-mono text-[#2B1409] focus:outline-none"
                />
              </label>
            </div>

            <label className="block">
              <span className="block text-xs font-bold text-[#3B1A0B] mb-1">
                Building / Street Address
              </span>
              <input
                type="text"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                placeholder="e.g. Plot 42, MG Road"
                className="w-full h-9 px-3 rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] text-xs text-[#2B1409] focus:outline-none"
              />
            </label>

            <label className="block">
              <span className="block text-xs font-bold text-[#3B1A0B] mb-1">City / Locality</span>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Bhubaneswar"
                className="w-full h-9 px-3 rounded-xl border border-[#E8D7C6] bg-[#FAF4EC] text-xs text-[#2B1409] focus:outline-none"
              />
            </label>

            <button
              type="submit"
              disabled={saving}
              style={{
                backgroundColor: 'var(--cafe-accent, #111111)',
                color: 'var(--cafe-accent-text, #FFFFFF)',
              }}
              className="w-full h-10 rounded-xl text-xs font-extrabold inline-flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-opacity disabled:opacity-60 cursor-pointer"
            >
              {saving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
              <span>{saving ? 'Saving Location…' : 'Save Business Location'}</span>
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
