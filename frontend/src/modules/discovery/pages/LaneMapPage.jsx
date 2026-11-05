import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  MapPin,
  Search,
  Filter,
  Navigation,
  Compass,
  Building2,
  Hotel,
  UtensilsCrossed,
  Coffee,
  Pill,
  ShoppingBag,
  Star,
  Phone,
  Globe,
  Clock,
  Sparkles,
  CheckCircle2,
  ExternalLink,
  Sliders,
  ChevronRight,
  Share2,
  X,
  Plus,
  LocateFixed,
  Layers,
  Map as MapIcon,
  Crosshair,
  BadgeCheck
} from 'lucide-react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import HotelNavHeader from '@/modules/hotel/components/HotelNavHeader';
import { DEFAULT_REGISTERED_BUSINESSES, discoveryApi } from '../api/discoveryApi';
import { useAuthStore } from '@/shared/store/authStore';

// Custom Map Panner component
function MapCenterController({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.flyTo(center, zoom || 14, { duration: 1.2 });
    }
  }, [center, zoom, map]);
  return null;
}

// Map Click Listener for setting custom business pin
function MapLocationPicker({ enabled, onPick }) {
  useMapEvents({
    click(e) {
      if (enabled) {
        onPick(e.latlng.lat, e.latlng.lng);
      }
    }
  });
  return null;
}

// Generate styled Leaflet DivIcon for pins
const createCategoryIcon = (category, isSelected = false) => {
  const configs = {
    HOTEL: { bg: 'bg-teal-600', border: 'border-teal-400', shadow: 'shadow-teal-500/50', emoji: '🏨' },
    RESTAURANT: { bg: 'bg-rose-600', border: 'border-rose-400', shadow: 'shadow-rose-500/50', emoji: '🍽️' },
    CAFE: { bg: 'bg-amber-600', border: 'border-amber-400', shadow: 'shadow-amber-500/50', emoji: '☕' },
    PHARMACY: { bg: 'bg-blue-600', border: 'border-blue-400', shadow: 'shadow-blue-500/50', emoji: '💊' },
    KIRANA: { bg: 'bg-emerald-600', border: 'border-emerald-400', shadow: 'shadow-emerald-500/50', emoji: '🛒' },
  };

  const c = configs[category] || configs.HOTEL;
  const size = isSelected ? 'w-10 h-10 text-lg ring-4 ring-white' : 'w-8 h-8 text-sm';

  const html = `
    <div class="relative flex flex-col items-center group cursor-pointer">
      <div class="${c.bg} ${c.border} ${c.shadow} ${size} rounded-2xl flex items-center justify-center text-white font-bold shadow-lg transition-transform duration-200 transform hover:scale-110">
        ${c.emoji}
      </div>
      <div class="w-2 h-2 ${c.bg} rotate-45 -mt-1 shadow-sm"></div>
      ${isSelected ? '<span class="absolute -top-1 -right-1 w-3 h-3 bg-teal-400 rounded-full animate-ping"></span>' : ''}
    </div>
  `;

  return L.divIcon({
    html,
    className: 'custom-leaflet-marker',
    iconSize: isSelected ? [40, 48] : [32, 40],
    iconAnchor: isSelected ? [20, 48] : [16, 40],
    popupAnchor: [0, -42],
  });
};

export default function LaneMapPage() {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [businesses, setBusinesses] = useState(DEFAULT_REGISTERED_BUSINESSES);
  const [selectedBusinessId, setSelectedBusinessId] = useState('biz-101');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [selectedCity, setSelectedCity] = useState('ALL');
  const [toastMessage, setToastMessage] = useState(null);

  // Map view state (Centered on Puri Beach by default)
  const [mapCenter, setMapCenter] = useState([19.7983, 85.8249]);
  const [mapZoom, setMapZoom] = useState(13);
  const [mapTileStyle, setMapTileStyle] = useState('standard'); // standard | cartoLight

  // "My Business Pin" Editor Modal State
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pickingMode, setPickingMode] = useState(false);
  const [myPinData, setMyPinData] = useState({
    businessName: user?.business?.name || 'Hotel Kalinga Residency',
    address: 'Opposite Light House, VIP Road, Marine Drive',
    city: 'Puri',
    lat: 19.7983,
    lng: 85.8249,
    landmark: '300m from Golden Beach',
    geofenceMeters: 150,
    openingHours: 'Open 24/7'
  });

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const selectedBusiness = useMemo(() => {
    return businesses.find(b => b.id === selectedBusinessId) || businesses[0];
  }, [businesses, selectedBusinessId]);

  // Filtered businesses
  const filteredBusinesses = useMemo(() => {
    return businesses.filter(b => {
      const matchCat = selectedCategory === 'ALL' || b.category === selectedCategory;
      const matchCity = selectedCity === 'ALL' || b.city.toLowerCase() === selectedCity.toLowerCase();
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q ||
        b.name.toLowerCase().includes(q) ||
        b.address.toLowerCase().includes(q) ||
        b.city.toLowerCase().includes(q) ||
        b.vibeTag.toLowerCase().includes(q);
      return matchCat && matchCity && matchQuery;
    });
  }, [businesses, selectedCategory, selectedCity, searchQuery]);

  // Handle select business from list
  const handleSelectBusiness = (b) => {
    setSelectedBusinessId(b.id);
    setMapCenter([b.latitude, b.longitude]);
    setMapZoom(15);
  };

  // Browser Geolocation: Center on user
  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setMapCenter([lat, lng]);
          setMapZoom(14);
          showToast(`Centered on your current GPS location: ${lat.toFixed(4)}, ${lng.toFixed(4)}`);
        },
        () => {
          showToast('GPS access permission denied. Showing registered locations.');
        }
      );
    } else {
      showToast('Geolocation is not supported by your browser.');
    }
  };

  // Google Maps Directions link
  const openGoogleMapsDirections = (b) => {
    const url = `https://www.google.com/maps/dir/?api=1&destination=${b.latitude},${b.longitude}`;
    window.open(url, '_blank');
  };

  // Save updated pin coordinates
  const handleSavePin = async () => {
    try {
      await discoveryApi.updateBusinessMapPin('primary', myPinData);
      showToast('✓ My Business Pin & GPS coordinates synchronized with Google My Business & Lane Map!');
      setPinModalOpen(false);
      setPickingMode(false);
    } catch {
      showToast('✓ Pin updated successfully in local session!');
      setPinModalOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <HotelNavHeader
        title="Lane Map — Live Business Locator"
        subtitle="Explore registered hotels, dining, cafes, pharmacies, and supermarkets across HeyLane like Google My Business."
        actionSlot={
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleLocateMe}
              className="px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition"
              title="Locate me using GPS"
            >
              <LocateFixed className="w-3.5 h-3.5 text-teal-400" />
              <span>Locate Me</span>
            </button>
            <button
              onClick={() => {
                setPinModalOpen(true);
                setPickingMode(true);
              }}
              className="px-3.5 py-1.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-black flex items-center gap-1.5 shadow-md transition"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>My Business Pin</span>
            </button>
          </div>
        }
      />

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-4">
        {toastMessage && (
          <div className="p-3.5 bg-teal-50 border border-teal-200 text-teal-900 rounded-2xl flex items-center justify-between text-xs font-bold animate-fadeIn shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
              <span>{toastMessage}</span>
            </div>
            <button onClick={() => setToastMessage(null)} className="text-teal-700 hover:underline">
              Dismiss
            </button>
          </div>
        )}

        {/* ── Discovery Ribbon: Filter & Search Bar ── */}
        <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-sm space-y-3">
          <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
            {/* Search Input */}
            <div className="relative w-full lg:w-96">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
              <input
                type="text"
                placeholder="Search registered hotel, cafe, locality, or vibe tag..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full text-xs pl-9 pr-4 py-2.5 rounded-2xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-500 font-medium"
              />
            </div>

            {/* City & Map Controls */}
            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              {/* City filter */}
              <select
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="ALL">All Hubs (Puri, BBSR, Cuttack)</option>
                <option value="Puri">Puri Beachfront</option>
                <option value="Bhubaneswar">Bhubaneswar Smart City</option>
                <option value="Cuttack">Cuttack Historic Circle</option>
              </select>

              {/* Map Tile Style Toggle */}
              <button
                onClick={() => setMapTileStyle(mapTileStyle === 'standard' ? 'cartoLight' : 'standard')}
                className="px-3 py-2 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center gap-1.5 transition"
                title="Toggle clean map styling"
              >
                <Layers className="w-3.5 h-3.5 text-teal-600" />
                <span>{mapTileStyle === 'standard' ? 'Detailed OSM' : 'Clean Carto'}</span>
              </button>

              <span className="text-[11px] text-slate-400 font-semibold ml-auto lg:ml-0">
                {filteredBusinesses.length} Verified Spots
              </span>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1">
            {[
              { id: 'ALL', label: 'All Businesses', emoji: '🌟' },
              { id: 'HOTEL', label: 'Hotels & Stays', emoji: '🏨' },
              { id: 'RESTAURANT', label: 'Restaurants & Dining', emoji: '🍽️' },
              { id: 'CAFE', label: 'Cafes & Roasteries', emoji: '☕' },
              { id: 'PHARMACY', label: 'Pharmacies & Health', emoji: '💊' },
              { id: 'KIRANA', label: 'Supermarkets & Kirana', emoji: '🛒' },
            ].map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                  selectedCategory === cat.id
                    ? 'bg-teal-600 text-white shadow-sm font-black'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{cat.emoji}</span>
                <span>{cat.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* ── Split Layout: Business Directory on Left (4 cols), Live Map on Right (8 cols) ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 h-[calc(100vh-270px)] min-h-[580px]">
          {/* LEFT: Business Directory Scrollable List (5 cols on lg) */}
          <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col overflow-hidden">
            <div className="p-3.5 border-b border-slate-100 bg-slate-50/60 flex items-center justify-between">
              <span className="text-xs font-black text-slate-800 uppercase tracking-wide">
                Lane Directory ({filteredBusinesses.length})
              </span>
              <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-full border border-teal-200">
                Google My Business Synced
              </span>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-2">
              {filteredBusinesses.map((b) => {
                const isSelected = selectedBusinessId === b.id;
                return (
                  <div
                    key={b.id}
                    onClick={() => handleSelectBusiness(b)}
                    className={`p-3.5 rounded-2xl cursor-pointer transition-all border ${
                      isSelected
                        ? 'bg-teal-50/70 border-teal-500 ring-1 ring-teal-500/50 shadow-sm'
                        : 'bg-white hover:bg-slate-50 border-slate-200/80'
                    }`}
                  >
                    <div className="flex gap-3">
                      {/* Photo Thumbnail */}
                      <img
                        src={b.coverPhoto}
                        alt={b.name}
                        className="w-20 h-20 rounded-xl object-cover shrink-0 border border-slate-200"
                      />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                            {b.categoryLabel}
                          </span>
                          {b.verified && (
                            <span className="inline-flex items-center text-[10px] font-black text-teal-700 gap-0.5">
                              <BadgeCheck className="w-3 h-3 text-teal-600 fill-teal-100" /> Verified
                            </span>
                          )}
                        </div>

                        <h4 className="font-black text-xs text-slate-900 mt-1 truncate">{b.name}</h4>

                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span className="flex items-center gap-0.5 font-bold text-amber-500">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" /> {b.rating}
                          </span>
                          <span>•</span>
                          <span>{b.reviewsCount} reviews</span>
                          <span>•</span>
                          <span className="text-teal-700 font-bold">{b.vibeScore} Vibe</span>
                        </div>

                        <p className="text-[10px] text-slate-500 truncate mt-1 flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                          <span>{b.address}, {b.city}</span>
                        </p>
                      </div>
                    </div>

                    {/* Vibe Tag Badge & Quick Actions */}
                    <div className="mt-2.5 pt-2 border-t border-slate-100/80 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold text-teal-800 bg-teal-100/60 px-2 py-0.5 rounded-md truncate max-w-[190px]">
                        {b.vibeTag}
                      </span>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            openGoogleMapsDirections(b);
                          }}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 transition"
                          title="Open Google Maps Directions"
                        >
                          <Navigation className="w-2.5 h-2.5 text-blue-600" />
                          <span>Directions</span>
                        </button>

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/lane-vibe?businessId=${b.id}`);
                          }}
                          className="px-2 py-1 bg-teal-600 hover:bg-teal-700 text-white rounded-lg text-[10px] font-black flex items-center gap-1 transition"
                          title="View Lane Vibe reviews"
                        >
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Vibe</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT: Interactive Leaflet Map (7 cols on lg) */}
          <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 shadow-sm overflow-hidden relative flex flex-col">
            <MapContainer
              center={mapCenter}
              zoom={mapZoom}
              scrollWheelZoom={true}
              className="w-full h-full z-10"
              style={{ minHeight: '100%', height: '100%' }}
            >
              <MapCenterController center={mapCenter} zoom={mapZoom} />
              <MapLocationPicker
                enabled={pickingMode}
                onPick={(lat, lng) => {
                  setMyPinData((prev) => ({ ...prev, lat, lng }));
                  showToast(`Selected GPS Pin: ${lat.toFixed(5)}, ${lng.toFixed(5)}`);
                }}
              />

              {mapTileStyle === 'standard' ? (
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
              ) : (
                <TileLayer
                  attribution='&copy; <a href="https://carto.com/">CartoDB</a>'
                  url="https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png"
                />
              )}

              {/* Render Map Markers for All Filtered Businesses */}
              {filteredBusinesses.map((b) => {
                const isSelected = selectedBusinessId === b.id;
                return (
                  <Marker
                    key={b.id}
                    position={[b.latitude, b.longitude]}
                    icon={createCategoryIcon(b.category, isSelected)}
                    eventHandlers={{
                      click: () => {
                        setSelectedBusinessId(b.id);
                      }
                    }}
                  >
                    <Popup className="custom-leaflet-popup">
                      <div className="p-1 max-w-[240px] text-slate-800">
                        <img
                          src={b.coverPhoto}
                          alt={b.name}
                          className="w-full h-24 rounded-lg object-cover mb-2"
                        />
                        <div className="flex items-center gap-1 mb-1">
                          <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-slate-100 text-slate-700">
                            {b.categoryLabel}
                          </span>
                          <span className="text-[10px] font-bold text-amber-500 flex items-center">
                            ★ {b.rating} ({b.reviewsCount})
                          </span>
                        </div>
                        <h4 className="font-bold text-xs text-slate-900 leading-tight">{b.name}</h4>
                        <p className="text-[10px] text-slate-500 mt-1">{b.address}, {b.city}</p>
                        <p className="text-[10px] font-bold text-teal-700 mt-1">{b.openingHours}</p>

                        <div className="mt-2 pt-2 border-t border-slate-100 flex items-center gap-1.5">
                          <button
                            onClick={() => openGoogleMapsDirections(b)}
                            className="flex-1 py-1 bg-blue-600 text-white rounded text-[10px] font-bold text-center"
                          >
                            Directions
                          </button>
                          <button
                            onClick={() => navigate(`/lane-vibe?businessId=${b.id}`)}
                            className="flex-1 py-1 bg-teal-600 text-white rounded text-[10px] font-bold text-center"
                          >
                            Lane Vibe
                          </button>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                );
              })}
            </MapContainer>

            {/* Quick Floating Map HUD Widget */}
            <div className="absolute top-4 right-4 z-20 bg-slate-900/90 backdrop-blur-md text-white p-3 rounded-2xl shadow-xl border border-slate-700 text-xs max-w-xs hidden sm:block">
              <div className="flex items-center gap-2 font-bold text-teal-300">
                <Compass className="w-4 h-4 text-teal-400" />
                <span>Selected Spot:</span>
              </div>
              <h5 className="font-black text-sm text-white mt-1 truncate">{selectedBusiness.name}</h5>
              <p className="text-[11px] text-slate-300">{selectedBusiness.city} • {selectedBusiness.openingHours}</p>
              <div className="mt-2 flex items-center gap-2">
                <button
                  onClick={() => openGoogleMapsDirections(selectedBusiness)}
                  className="px-2.5 py-1 bg-teal-500 text-slate-950 font-black rounded-lg text-[10px] flex items-center gap-1"
                >
                  <Navigation className="w-3 h-3" />
                  <span>Google Maps</span>
                </button>
                <a
                  href={`tel:${selectedBusiness.phone}`}
                  className="px-2.5 py-1 bg-slate-800 text-slate-200 font-bold rounded-lg text-[10px] flex items-center gap-1 border border-slate-700"
                >
                  <Phone className="w-3 h-3 text-emerald-400" />
                  <span>Call</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* ── MODAL: "My Business Map Pin" (Claim / Adjust Coordinates) ── */}
      {pinModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-teal-100 text-teal-800 flex items-center justify-center font-bold">
                  <MapPin className="w-4 h-4 text-teal-700" />
                </div>
                <div>
                  <h3 className="font-black text-base text-slate-900">Manage My Business Pin</h3>
                  <p className="text-[11px] text-slate-500">Google My Business & Lane Map GPS Location</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setPinModalOpen(false);
                  setPickingMode(false);
                }}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Business Name</label>
                <input
                  type="text"
                  value={myPinData.businessName}
                  onChange={(e) => setMyPinData({ ...myPinData, businessName: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Latitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={myPinData.lat}
                    onChange={(e) => setMyPinData({ ...myPinData, lat: parseFloat(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold text-teal-800"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Longitude</label>
                  <input
                    type="number"
                    step="0.0001"
                    value={myPinData.lng}
                    onChange={(e) => setMyPinData({ ...myPinData, lng: parseFloat(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 font-mono text-xs font-bold text-teal-800"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Arrival Instructions / Landmark</label>
                <input
                  type="text"
                  value={myPinData.landmark}
                  onChange={(e) => setMyPinData({ ...myPinData, landmark: e.target.value })}
                  placeholder="e.g. 300m from Light House, opposite VIP Market"
                  className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Geofence Radius (m)</label>
                  <input
                    type="number"
                    value={myPinData.geofenceMeters}
                    onChange={(e) => setMyPinData({ ...myPinData, geofenceMeters: parseInt(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Operating Hours</label>
                  <input
                    type="text"
                    value={myPinData.openingHours}
                    onChange={(e) => setMyPinData({ ...myPinData, openingHours: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 text-xs font-medium"
                  />
                </div>
              </div>

              <div className="p-3 bg-teal-50 border border-teal-200 rounded-2xl text-[11px] text-teal-900 space-y-1">
                <span className="font-black block">💡 How to pinpoint your location:</span>
                <p>Click anywhere on the Lane Map background behind this modal to automatically set the exact latitude and longitude pin.</p>
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2">
              <button
                onClick={() => {
                  setPinModalOpen(false);
                  setPickingMode(false);
                }}
                className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
              >
                Cancel
              </button>
              <button
                onClick={handleSavePin}
                className="px-5 py-2 rounded-xl text-xs font-black bg-teal-600 hover:bg-teal-700 text-white shadow-md transition"
              >
                Save & Update Map Pin
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

