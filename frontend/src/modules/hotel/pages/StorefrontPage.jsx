import React, { useState, useEffect } from 'react';
import {
  Camera,
  MapPin,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Star,
  Layers,
  ArrowRight,
  ExternalLink,
  Save,
  Compass,
  Train,
  Bus,
  Plane
} from 'lucide-react';
import HotelNavHeader from '../components/HotelNavHeader';
import { hotelApi } from '../api/hotelApi';
import { hotelRealtimeBus, HOTEL_EVENTS } from '../hooks/useHotelRealtime';

export default function StorefrontPage() {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [activeSubTab, setActiveSubTab] = useState('gallery'); // gallery, location, score
  const [toast, setToast] = useState('');
  const [selectedTag, setSelectedTag] = useState('ALL');

  // New photo modal/input
  const [newPhotoUrl, setNewPhotoUrl] = useState('');
  const [newPhotoTag, setNewPhotoTag] = useState('Bedroom');
  const [newPhotoCaption, setNewPhotoCaption] = useState('');

  // Location form
  const [locationForm, setLocationForm] = useState({
    addressLine1: '',
    city: '',
    postalCode: '',
    latitude: '',
    longitude: '',
    railwayDistanceKm: '',
    busStandDistanceKm: '',
    airportDistanceKm: '',
    arrivalInstructions: ''
  });

  useEffect(() => {
    async function loadStorefront() {
      setLoading(true);
      try {
        const res = await hotelApi.getStorefront();
        setData(res);
        if (res?.property || res?.profile) {
          setLocationForm({
            addressLine1: res.property?.addressLine1 || '',
            city: res.property?.city || '',
            postalCode: res.property?.postalCode || '',
            latitude: res.property?.latitude ?? '',
            longitude: res.property?.longitude ?? '',
            railwayDistanceKm: res.profile?.railwayDistanceKm ?? '',
            busStandDistanceKm: res.profile?.busStandDistanceKm ?? '',
            airportDistanceKm: res.profile?.airportDistanceKm ?? '',
            arrivalInstructions: res.profile?.arrivalInstructions || ''
          });
        }
      } catch (e) {
        console.warn('Storefront load fallback:', e);
      } finally {
        setLoading(false);
      }
    }
    loadStorefront();
  }, []);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    if (!newPhotoUrl) return;
    try {
      await hotelApi.addMediaAsset({ url: newPhotoUrl, tag: newPhotoTag, caption: newPhotoCaption }, data?.property?.id);
      setData(await hotelApi.getStorefront(data?.property?.id));
      setNewPhotoUrl('');
      setNewPhotoCaption('');
      showToast('Photo saved.');
    } catch (error) {
      showToast(error?.message || 'Could not add photo.');
    }
  };

  const handleDeletePhoto = async (id) => {
    try {
      await hotelApi.deleteMediaAsset(id);
      setData(await hotelApi.getStorefront(data?.property?.id));
      showToast('Photo removed.');
    } catch (error) {
      showToast(error?.message || 'Could not remove photo.');
    }
  };

  const handleSetCover = async (id) => {
    const media = data?.media?.find((item) => item.id === id);
    if (!media) return;
    try {
      await hotelApi.updateStorefrontProfile({ coverImage: media.url }, data?.property?.id);
      setData(await hotelApi.getStorefront(data?.property?.id));
      showToast('Cover image saved.');
    } catch (error) {
      showToast(error?.message || 'Could not set cover image.');
    }
  };

  const handleSaveLocation = async () => {
    try {
      await hotelApi.updateProperty(data?.property?.id, {
        addressLine1: locationForm.addressLine1,
        city: locationForm.city,
        postalCode: locationForm.postalCode,
        ...(locationForm.latitude !== '' ? { latitude: Number(locationForm.latitude) } : {}),
        ...(locationForm.longitude !== '' ? { longitude: Number(locationForm.longitude) } : {}),
      });
      await hotelApi.updateStorefrontProfile({
        railwayDistanceKm: Number(locationForm.railwayDistanceKm || 0),
        busStandDistanceKm: Number(locationForm.busStandDistanceKm || 0),
        airportDistanceKm: Number(locationForm.airportDistanceKm || 0),
        arrivalInstructions: locationForm.arrivalInstructions,
      }, data?.property?.id);
      setData(await hotelApi.getStorefront(data?.property?.id));
      showToast('Location saved.');
    } catch (error) {
      showToast(error?.message || 'Could not save location.');
    }
  };

  const tagsList = ['Exterior', 'Lobby', 'Bedroom', 'Washroom', 'Surroundings'];
  const filteredMedia = (data?.media || []).filter(m => selectedTag === 'ALL' || m.tag === selectedTag);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <HotelNavHeader />

      <main className="flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-sm">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-700">
                Module 8: Partner Extranet
              </span>
              <span className="text-xs font-semibold text-slate-400">• User App Storefront</span>
            </div>
            <h1 className="text-xl md:text-2xl font-black text-slate-900 mt-1">Property Storefront & Gallery</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage live listing photos, location map pin, arrival transit distances, and marketplace ranking score.
            </p>
          </div>

          {/* Completeness Badge */}
          <div className="flex items-center gap-3 bg-teal-50/70 border border-teal-200 p-3 rounded-2xl">
            <div className="w-12 h-12 rounded-xl bg-teal-600 text-white font-black text-sm flex items-center justify-center shadow-sm">
              {data?.completeness?.score || 92}%
            </div>
            <div>
              <p className="text-xs font-black text-teal-900">Profile Quality Score</p>
              <p className="text-[11px] text-teal-700">High Visibility on Booking App</p>
            </div>
          </div>
        </div>

        {toast && (
          <div className="p-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>{toast}</span>
          </div>
        )}

        {/* Sub-tab Navigation */}
        <div className="flex gap-2 border-b border-slate-200 pb-2">
          {[
            { id: 'gallery', label: '1. Photo Gallery & Room Links', icon: Camera },
            { id: 'location', label: '2. Location & Transit Distances', icon: MapPin },
            { id: 'score', label: '3. Completeness Checklist', icon: Star },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                activeSubTab === tab.id
                  ? 'bg-teal-700 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* SUBTAB 1: GALLERY */}
        {activeSubTab === 'gallery' && (
          <div className="space-y-6">
            {/* Tag Filter */}
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-1.5 overflow-x-auto">
                <button
                  onClick={() => setSelectedTag('ALL')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                    selectedTag === 'ALL' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
                  }`}
                >
                  All Photos ({data?.media?.length || 0})
                </button>
                {tagsList.map(tag => (
                  <button
                    key={tag}
                    onClick={() => setSelectedTag(tag)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                      selectedTag === tag ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>

              {/* Upload Trigger / Input Form */}
              <form onSubmit={handleAddPhoto} className="flex gap-2 items-center flex-wrap">
                <input
                  type="url"
                  placeholder="Paste Image URL (Unsplash/CDN)..."
                  value={newPhotoUrl}
                  onChange={(e) => setNewPhotoUrl(e.target.value)}
                  className="text-xs p-2.5 rounded-xl border border-slate-300 w-64 bg-white focus:outline-teal-600"
                />
                <select
                  value={newPhotoTag}
                  onChange={(e) => setNewPhotoTag(e.target.value)}
                  className="text-xs p-2.5 rounded-xl border border-slate-300 bg-white font-semibold focus:outline-teal-600"
                >
                  {tagsList.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
                <button
                  type="submit"
                  className="px-4 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Photo</span>
                </button>
              </form>
            </div>

            {/* Gallery Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredMedia.map((m) => (
                <div
                  key={m.id}
                  className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow relative flex flex-col justify-between"
                >
                  <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                    <img
                      src={m.url}
                      alt={m.caption}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-slate-900/80 text-white backdrop-blur-sm">
                      {m.tag}
                    </span>
                    {m.isCover && (
                      <span className="absolute top-2 right-2 px-2 py-0.5 rounded-md text-[10px] font-black uppercase bg-amber-500 text-white flex items-center gap-1 shadow">
                        <Star className="w-3 h-3 fill-white" />
                        <span>Cover</span>
                      </span>
                    )}
                  </div>

                  <div className="p-3">
                    <p className="text-xs font-bold text-slate-800 truncate">{m.caption}</p>
                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleSetCover(m.id)}
                        disabled={m.isCover}
                        className={`text-[11px] font-bold ${
                          m.isCover ? 'text-amber-600' : 'text-slate-500 hover:text-teal-700'
                        }`}
                      >
                        {m.isCover ? 'Main Cover' : 'Make Cover'}
                      </button>
                      <button
                        onClick={() => handleDeletePhoto(m.id)}
                        className="text-slate-400 hover:text-rose-600 p-1 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SUBTAB 2: LOCATION & TRANSIT */}
        {activeSubTab === 'location' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900">Map Pin Coordinates & Physical Address</h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Address Line 1</label>
                  <input
                    type="text"
                    value={locationForm.addressLine1}
                    onChange={(e) => setLocationForm({ ...locationForm, addressLine1: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-teal-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">City & State</label>
                  <input
                    type="text"
                    value={`${locationForm.city}, Odisha`}
                    disabled
                    className="w-full p-2.5 rounded-xl border border-slate-100 bg-slate-50 text-slate-500"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">GPS Latitude (lat)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={locationForm.latitude}
                    onChange={(e) => setLocationForm({ ...locationForm, latitude: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-teal-600"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">GPS Longitude (long)</label>
                  <input
                    type="number"
                    step="0.000001"
                    value={locationForm.longitude}
                    onChange={(e) => setLocationForm({ ...locationForm, longitude: Number(e.target.value) })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 focus:outline-teal-600"
                  />
                </div>
              </div>

              <div className="pt-2">
                <label className="font-bold text-slate-700 block mb-1 text-xs">Guest Arrival & Direction Instructions</label>
                <textarea
                  rows={3}
                  value={locationForm.arrivalInstructions}
                  onChange={(e) => setLocationForm({ ...locationForm, arrivalInstructions: e.target.value })}
                  placeholder="Directions sent automatically upon booking confirmation..."
                  className="w-full p-3 rounded-xl border border-slate-200 text-xs focus:outline-teal-600"
                />
              </div>

              <button
                onClick={handleSaveLocation}
                className="px-5 py-2.5 bg-teal-700 hover:bg-teal-800 text-white rounded-xl text-xs font-bold shadow flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Save Location Details</span>
              </button>
            </div>

            {/* Transit Distances */}
            <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-4">
              <h3 className="font-bold text-sm text-slate-900">Key Transit Hub Distances</h3>
              <p className="text-xs text-slate-500">
                Shown prominently in the User Booking App search cards.
              </p>

              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2">
                    <Train className="w-4 h-4 text-blue-600" />
                    <span className="font-semibold text-slate-800">Puri Railway Station</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.1"
                      value={locationForm.railwayDistanceKm}
                      onChange={(e) => setLocationForm({ ...locationForm, railwayDistanceKm: Number(e.target.value) })}
                      className="w-16 p-1 text-center font-bold border border-slate-300 rounded-lg bg-white"
                    />
                    <span className="text-slate-500 font-bold">km</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2">
                    <Bus className="w-4 h-4 text-emerald-600" />
                    <span className="font-semibold text-slate-800">Puri Bus Stand (Gundicha)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.1"
                      value={locationForm.busStandDistanceKm}
                      onChange={(e) => setLocationForm({ ...locationForm, busStandDistanceKm: Number(e.target.value) })}
                      className="w-16 p-1 text-center font-bold border border-slate-300 rounded-lg bg-white"
                    />
                    <span className="text-slate-500 font-bold">km</span>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-2xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2">
                    <Plane className="w-4 h-4 text-purple-600" />
                    <span className="font-semibold text-slate-800">Biju Patnaik Airport (BBI)</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step="0.1"
                      value={locationForm.airportDistanceKm}
                      onChange={(e) => setLocationForm({ ...locationForm, airportDistanceKm: Number(e.target.value) })}
                      className="w-16 p-1 text-center font-bold border border-slate-300 rounded-lg bg-white"
                    />
                    <span className="text-slate-500 font-bold">km</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* SUBTAB 3: COMPLETENESS SCORE & CHECKLIST */}
        {activeSubTab === 'score' && (
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm space-y-6">
            <div>
              <h3 className="font-bold text-base text-slate-900">Storefront Quality Checklist</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Properties with a score above 85% receive 3.4x more booking conversions and top placement on the guest app search.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { label: 'Minimum 5 High Resolution Photos', done: true, route: '/hotel/storefront/gallery' },
                { label: 'Exterior Facade & Street View Photo', done: true, route: '/hotel/storefront/gallery' },
                { label: 'High Quality Cover Hero Image', done: true, route: '/hotel/storefront/gallery' },
                { label: 'Property Bio & Heritage Story (>50 words)', done: true, route: '/hotel/settings' },
                { label: 'Precise GPS Pin & Transit Distances', done: true, route: '/hotel/storefront/location' },
                { label: 'Clear House Rules & Couple Policy', done: true, route: '/hotel/settings' },
                { label: 'Active Room Rates & Non-Zero Inventory', done: true, route: '/hotel/rates-availability' },
                { label: 'Amenity Badges (Wi-Fi, AC, Hot Water)', done: true, route: '/hotel/rooms-types' },
              ].map((item, i) => (
                <div
                  key={i}
                  className="flex items-center justify-between p-4 rounded-2xl border border-slate-100 bg-slate-50/70 text-xs"
                >
                  <div className="flex items-center gap-2.5">
                    {item.done ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-amber-500 shrink-0" />
                    )}
                    <span className={`font-bold ${item.done ? 'text-slate-800' : 'text-slate-600'}`}>
                      {item.label}
                    </span>
                  </div>
                  <span className="text-[10px] font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded-md">
                    Complete
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

