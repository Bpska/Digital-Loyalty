import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Search, MapPin, Phone, Star, Clock, ExternalLink, Building2 } from 'lucide-react';
import { publicDirectoryApi } from '../api/publicDirectoryApi';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'CAFE', label: 'Cafés' },
  { key: 'RESTAURANT', label: 'Restaurants' },
  { key: 'HOTEL', label: 'Hotels & Stays' },
  { key: 'SALON', label: 'Salons & Spa' },
  { key: 'KIRANA', label: 'Grocery' },
  { key: 'CLINIC', label: 'Clinics' },
];

export default function PublicDirectoryPage() {
  const { city: routeCity, category: routeCategory } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [city, setCity] = useState(routeCity ? routeCity.replace(/-/g, ' ') : '');
  const [category, setCategory] = useState(routeCategory ? routeCategory.toUpperCase() : 'all');
  const [openOnly, setOpenOnly] = useState(false);
  const [sort, setSort] = useState('rating');

  const [places, setPlaces] = useState([]);
  const [cities, setCities] = useState([]);
  const [meta, setMeta] = useState({ page: 1, total: 0, totalPages: 1 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setCity(routeCity ? routeCity.replace(/-/g, ' ') : '');
  }, [routeCity]);

  useEffect(() => {
    setCategory(routeCategory ? routeCategory.toUpperCase() : 'all');
  }, [routeCategory]);

  useEffect(() => {
    const labelCity = city ? ` in ${city}` : '';
    const labelCat = category && category !== 'all' ? category : 'Local Businesses';
    document.title = `Best ${labelCat}${labelCity} | HeyLane Directory`;
  }, [city, category]);

  useEffect(() => {
    publicDirectoryApi.getCities().then((res) => {
      setCities(Array.isArray(res?.cities) ? res.cities : []);
    }).catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    publicDirectoryApi
      .listPlaces({
        city,
        category: category === 'all' ? undefined : category,
        q: query,
        isOpen: openOnly ? 'true' : undefined,
        sort,
        limit: 24,
      })
      .then((res) => {
        if (!active) return;
        setPlaces(Array.isArray(res?.items) ? res.items : []);
        setMeta(res?.meta || { page: 1, total: 0, totalPages: 1 });
      })
      .catch(() => {
        if (active) setPlaces([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [city, category, query, openOnly, sort]);

  return (
    <div className="min-h-screen bg-[#F7FAF8] text-slate-900">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/directory" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007A61] text-white font-black">
              H
            </div>
            <div>
              <div className="text-base font-extrabold tracking-tight text-slate-900">HeyLane</div>
              <div className="text-[11px] font-medium text-[#007A61]">Local Business Directory</div>
            </div>
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/register-business"
              className="rounded-xl border border-[#007A61]/30 px-3.5 py-2 text-xs font-bold text-[#007A61] hover:bg-emerald-50"
            >
              List Your Business
            </Link>
            <Link
              to="/login"
              className="rounded-xl bg-[#007A61] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#00634E]"
            >
              Business Login
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Search */}
      <section className="bg-gradient-to-br from-[#005C49] via-[#007A61] to-[#059669] px-4 py-10 text-white">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-2xl sm:text-4xl font-black tracking-tight">
            Discover Trusted Local Places{city ? ` in ${city}` : ''}
          </h1>
          <p className="mt-2 text-sm text-emerald-100">
            Verified cafés, restaurants, hotels, salons &amp; stores — live hours, menus, services &amp; Lane Vibe reviews.
          </p>

          <div className="mt-6 flex flex-col sm:flex-row gap-2.5 rounded-2xl bg-white p-2 shadow-xl text-slate-900">
            <div className="flex items-center gap-2 border-b sm:border-b-0 sm:border-r border-slate-200 px-3 py-2 sm:w-48">
              <MapPin className="h-4 w-4 text-[#007A61] shrink-0" />
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City (e.g. Bhubaneswar)"
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
            <div className="flex flex-1 items-center gap-2 px-3 py-2">
              <Search className="h-4 w-4 text-slate-400 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search cafés, hotels, salons, dishes, areas..."
                className="w-full bg-transparent text-sm outline-none"
              />
            </div>
          </div>

          {/* City Quick Chips */}
          {cities.length > 0 && (
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => { setCity(''); navigate('/directory'); }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  !city ? 'bg-white text-[#007A61]' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                All Cities
              </button>
              {cities.slice(0, 8).map((c) => (
                <button
                  key={c.slug}
                  type="button"
                  onClick={() => navigate(`/in/${c.slug}`)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                    city.toLowerCase() === c.name.toLowerCase()
                      ? 'bg-white text-[#007A61]'
                      : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                >
                  {c.name} ({c.count})
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Filters & Results */}
      <main className="mx-auto max-w-6xl px-4 py-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((c) => (
              <button
                key={c.key}
                type="button"
                onClick={() => setCategory(c.key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition ${
                  category === c.key
                    ? 'bg-[#007A61] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:border-[#007A61]'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3 text-xs">
            <label className="flex items-center gap-1.5 font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={openOnly}
                onChange={(e) => setOpenOnly(e.target.checked)}
                className="accent-[#007A61]"
              />
              Open Now
            </label>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700"
            >
              <option value="rating">Top Rated</option>
              <option value="recent">Recently Updated</option>
            </select>
          </div>
        </div>

        <div className="mt-4 text-xs font-semibold text-slate-500">
          {loading ? 'Searching verified businesses...' : `${meta.total} verified business${meta.total === 1 ? '' : 'es'} found`}
        </div>

        {loading ? (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div key={n} className="h-72 animate-pulse rounded-2xl bg-white border border-slate-200" />
            ))}
          </div>
        ) : places.length === 0 ? (
          <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Building2 className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-bold text-slate-800">No matching places found</h2>
            <p className="mt-1 text-xs text-slate-500">Try clearing your filters or searching another city.</p>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {places.map((p) => {
              const img = publicDirectoryApi.resolveImage(p.coverUrl);
              const mapsUrl =
                p.latitude && p.longitude
                  ? `https://www.google.com/maps/search/?api=1&query=${p.latitude},${p.longitude}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.address || p.businessName)}`;
              return (
                <article
                  key={p.branchId || p.id}
                  className="flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition"
                >
                  <Link to={`/place/${p.slug}`} className="relative block h-44 bg-slate-100">
                    {img ? (
                      <img src={img} alt={p.businessName} className="h-full w-full object-cover" loading="lazy" />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-emerald-50 text-[#007A61] font-bold text-lg">
                        {p.businessName.slice(0, 2).toUpperCase()}
                      </div>
                    )}
                    <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white">
                      {p.category}
                    </span>
                    {p.isOpen !== null && (
                      <span
                        className={`absolute right-3 top-3 rounded-full px-2.5 py-1 text-[10px] font-bold ${
                          p.isOpen ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                        }`}
                      >
                        {p.isOpen ? 'Open' : 'Closed'}
                      </span>
                    )}
                  </Link>
                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-start justify-between gap-2">
                      <Link to={`/place/${p.slug}`} className="text-base font-extrabold text-slate-900 hover:text-[#007A61]">
                        {p.businessName}
                      </Link>
                      {p.vibeScore > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-700 shrink-0">
                          <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                          {p.vibeScore}
                        </span>
                      )}
                    </div>
                    {p.tagline && <p className="mt-1 text-xs text-slate-600 line-clamp-1">{p.tagline}</p>}
                    <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-500 line-clamp-2">
                      <MapPin className="h-3.5 w-3.5 mt-0.5 text-[#007A61] shrink-0" />
                      <span>{p.address || p.city}</span>
                    </p>
                    {p.openingHours && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span>{p.openingHours}</span>
                      </p>
                    )}

                    <div className="mt-auto pt-4 flex items-center gap-2">
                      <Link
                        to={`/place/${p.slug}`}
                        className="flex-1 rounded-xl bg-[#007A61] px-3 py-2 text-center text-xs font-bold text-white hover:bg-[#00634E]"
                      >
                        View Profile
                      </Link>
                      {p.phone && (
                        <a
                          href={`tel:${p.phone}`}
                          className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:border-[#007A61] hover:text-[#007A61]"
                          title={`Call ${p.phone}`}
                        >
                          <Phone className="h-4 w-4" />
                        </a>
                      )}
                      <a
                        href={mapsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-xl border border-slate-200 p-2 text-slate-700 hover:border-[#007A61] hover:text-[#007A61]"
                        title="Directions"
                      >
                        <ExternalLink className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
