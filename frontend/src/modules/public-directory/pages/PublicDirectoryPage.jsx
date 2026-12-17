import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  Phone,
  Star,
  Clock,
  SlidersHorizontal,
  X,
  CheckCircle2,
  Building2,
  MessageCircle,
  ChevronRight,
} from 'lucide-react';
import { publicDirectoryApi } from '../api/publicDirectoryApi';

const CATEGORIES = [
  { key: 'all', label: 'All' },
  { key: 'CAFE', label: 'Cafés' },
  { key: 'RESTAURANT', label: 'Restaurants' },
  { key: 'HOTEL', label: 'Hotels' },
  { key: 'SALON', label: 'Salons & Spa' },
  { key: 'KIRANA', label: 'Grocery' },
  { key: 'CLINIC', label: 'Clinics' },
];

export default function PublicDirectoryPage() {
  const { city: routeCity, category: routeCategory } = useParams();
  const navigate = useNavigate();

  const [query, setQuery] = useState('');
  const [city, setCity] = useState(routeCity ? routeCity.replace(/-/g, ' ') : '');
  const [area, setArea] = useState('');
  const [category, setCategory] = useState(routeCategory ? routeCategory.toUpperCase() : 'all');
  const [openOnly, setOpenOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);
  const [sort, setSort] = useState('rating');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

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
    const labelCat = CATEGORIES.find((c) => c.key === category)?.label || 'Local Businesses';
    document.title = `${labelCat}${labelCity} With Ratings, Reviews and Contacts | HeyLane`;
  }, [city, category]);

  useEffect(() => {
    publicDirectoryApi
      .getCities()
      .then((res) => setCities(Array.isArray(res?.cities) ? res.cities : []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    publicDirectoryApi
      .listPlaces({
        city,
        area,
        category: category === 'all' ? undefined : category,
        q: query,
        isOpen: openOnly ? 'true' : undefined,
        sort,
        limit: 30,
      })
      .then((res) => {
        if (!active) return;
        const raw = Array.isArray(res?.items) ? res.items : [];
        const ratingFiltered =
          minRating > 0 ? raw.filter((item) => Number(item.vibeScore || 0) >= minRating) : raw;
        setPlaces(ratingFiltered);
        setMeta({
          page: res?.meta?.page || 1,
          total: minRating > 0 ? ratingFiltered.length : res?.meta?.total || ratingFiltered.length,
          totalPages: res?.meta?.totalPages || 1,
        });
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
  }, [city, area, category, query, openOnly, minRating, sort]);

  const activeFilterCount =
    (city ? 1 : 0) +
    (area ? 1 : 0) +
    (category !== 'all' ? 1 : 0) +
    (openOnly ? 1 : 0) +
    (minRating > 0 ? 1 : 0);

  const resetFilters = () => {
    setQuery('');
    setCity('');
    setArea('');
    setCategory('all');
    setOpenOnly(false);
    setMinRating(0);
    setSort('rating');
    if (routeCity || routeCategory) navigate('/directory');
  };

  const catLabel =
    category === 'all'
      ? 'Businesses'
      : CATEGORIES.find((c) => c.key === category)?.label || 'Businesses';
  const displayCity = city
    ? city
        .trim()
        .split(/\s+/)
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(' ')
    : '';

  return (
    <div className="min-h-screen bg-[#F7F6F2] text-slate-900">
      {/* Top Navbar (HeyLane Brand Theme) */}
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
        <div className="mx-auto max-w-7xl px-4 py-3 flex flex-col md:flex-row md:items-center gap-3">
          <div className="flex items-center justify-between gap-4">
            <Link to="/directory" className="flex items-center shrink-0">
              <img
                src="/logo-horizontal.svg"
                alt="HeyLane"
                className="h-8 w-auto object-contain"
              />
            </Link>
            <div className="flex items-center gap-2 md:hidden">
              <Link
                to="/login"
                className="rounded-xl bg-[#0D503C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#083B2C] transition"
              >
                Login
              </Link>
            </div>
          </div>

          {/* Location + Search Bar */}
          <div className="flex-1 flex items-center gap-2">
            <div className="flex items-center rounded-xl border border-slate-200 bg-[#F7F6F2] focus-within:bg-white focus-within:border-[#0D503C] focus-within:ring-2 focus-within:ring-[#0D503C]/15 w-36 sm:w-48 px-3 py-2 shrink-0 transition">
              <MapPin className="h-4 w-4 text-[#0D503C] mr-1.5 shrink-0" />
              <input
                type="text"
                name="directory_city"
                autoComplete="off"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="All Cities"
                className="w-full bg-transparent text-xs sm:text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none"
              />
            </div>
            <div className="flex flex-1 items-center rounded-xl border border-slate-200 bg-[#F7F6F2] focus-within:bg-white focus-within:border-[#0D503C] focus-within:ring-2 focus-within:ring-[#0D503C]/15 overflow-hidden transition">
              <input
                type="text"
                name="directory_query"
                autoComplete="off"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search for Cafés, Hotels, Salons, Restaurants..."
                className="w-full bg-transparent px-3.5 py-2 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="px-2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                className="bg-[#0D503C] px-4 py-2.5 text-white hover:bg-[#083B2C] shrink-0 transition"
                aria-label="Search"
              >
                <Search className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="hidden md:flex items-center gap-3 shrink-0 text-xs font-semibold">
            <Link
              to="/register-business"
              className="text-slate-700 hover:text-[#0D503C] flex flex-col leading-tight transition"
            >
              <span className="text-[9px] font-extrabold uppercase tracking-wider text-[#B68424]">Business</span>
              <span>Free Listing</span>
            </Link>
            <Link
              to="/login"
              className="rounded-xl bg-[#0D503C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#083B2C] shadow-xs transition"
            >
              Login / Sign Up
            </Link>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="mx-auto max-w-7xl px-4 py-6">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
          <Link to="/directory" className="hover:text-[#0D503C] font-medium transition">Directory</Link>
          {displayCity && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span className="font-medium text-slate-700">{displayCity}</span>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
          <span className="font-semibold text-slate-800">{meta.total} {meta.total === 1 ? 'Listing' : 'Listings'}</span>
        </nav>

        <h1 className="mt-2.5 text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
          Best {catLabel}{displayCity ? ` in ${displayCity}` : ''} — Ratings, Reviews &amp; Contacts
        </h1>

        {/* Horizontal Filter Bar (HeyLane Style) */}
        <div className="mt-4 flex flex-wrap items-center gap-2 pb-4 border-b border-slate-200/80">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0D503C]"
          >
            <option value="rating">Sort by: Top Rated</option>
            <option value="recent">Sort by: Recently Updated</option>
          </select>

          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 outline-none focus:border-[#0D503C]"
          >
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setOpenOnly((v) => !v)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              openOnly
                ? 'border-[#0D503C] bg-[#ECF5F1] text-[#0D503C]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-[#0D503C]/40'
            }`}
          >
            Open Now
          </button>

          <button
            type="button"
            onClick={() => setMinRating((v) => (v === 4 ? 0 : 4))}
            className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition ${
              minRating === 4
                ? 'border-[#0D503C] bg-[#ECF5F1] text-[#0D503C]'
                : 'border-slate-200 bg-white text-slate-700 hover:border-[#0D503C]/40'
            }`}
          >
            Rating 4.0+ ★
          </button>

          <input
            type="text"
            value={area}
            onChange={(e) => setArea(e.target.value)}
            placeholder="Area / Locality..."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-[#0D503C] w-36"
          />

          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#0D503C]/40 hover:bg-[#ECF5F1]/50 transition"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#0D503C]" />
            All Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </button>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={resetFilters}
              className="text-xs font-semibold text-[#0D503C] hover:underline ml-1"
            >
              Reset
            </button>
          )}
        </div>

        {/* 2-Column Content: Listings on Left, Quick Cities / List Business on Right */}
        <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Listings */}
          <div className="lg:col-span-8 space-y-4">
            {loading ? (
              [1, 2, 3, 4].map((n) => (
                <div key={n} className="h-44 animate-pulse rounded-xl border border-slate-200 bg-slate-50" />
              ))
            ) : places.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-10 text-center">
                <Building2 className="mx-auto h-10 w-10 text-slate-300" />
                <p className="mt-3 text-sm font-bold text-slate-800">No matching businesses found</p>
                <p className="mt-1 text-xs text-slate-500">Try clearing filters or searching another city.</p>
              </div>
            ) : (
              places.map((p) => {
                const img = publicDirectoryApi.resolveImage(p.coverUrl);
                const cleanPhone = p.phone ? p.phone.replace(/\D/g, '') : '';
                const waUrl = cleanPhone ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}` : null;
                return (
                  <article
                    key={p.branchId || p.id}
                    className="flex flex-col sm:flex-row gap-4 rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs hover:shadow-md hover:border-[#0D503C]/30 transition"
                  >
                    <Link
                      to={`/place/${p.slug}`}
                      className="relative block h-44 sm:h-40 sm:w-48 shrink-0 overflow-hidden rounded-xl bg-[#ECF5F1]"
                    >
                      {img ? (
                        <img src={img} alt={p.businessName} className="h-full w-full object-cover" loading="lazy" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-[#ECF5F1] text-[#0D503C] font-bold text-xl">
                          {p.businessName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                    </Link>

                    <div className="flex flex-1 flex-col justify-between min-w-0">
                      <div>
                        <div className="flex flex-wrap items-baseline gap-2">
                          <Link
                            to={`/place/${p.slug}`}
                            className="text-lg font-bold text-slate-900 hover:text-[#0D503C] transition"
                          >
                            {p.businessName}
                          </Link>
                          <span className="text-xs text-slate-500">· {p.category}</span>
                        </div>

                        <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs">
                          {p.vibeScore > 0 && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-[#0D503C] px-2 py-0.5 font-bold text-white">
                              {p.vibeScore} <Star className="h-3 w-3 fill-[#C89B3C] text-[#C89B3C]" />
                            </span>
                          )}
                          {p.reviewCount > 0 && (
                            <span className="text-slate-600 font-medium">{p.reviewCount} Ratings</span>
                          )}
                          <span className="inline-flex items-center gap-1 font-semibold text-[#0D503C]">
                            <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                          </span>
                        </div>

                        <p className="mt-2 flex items-start gap-1.5 text-xs text-slate-600">
                          <MapPin className="h-3.5 w-3.5 mt-0.5 text-[#0D503C]/70 shrink-0" />
                          <span className="line-clamp-1">{p.address || p.city}</span>
                        </p>

                        <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                          {p.isOpen !== null && (
                            <span className={p.isOpen ? 'text-[#0D503C] font-semibold' : 'text-rose-600 font-semibold'}>
                              {p.isOpen ? 'Open Now' : 'Closed'}
                            </span>
                          )}
                          {p.openingHours && (
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" /> {p.openingHours}
                            </span>
                          )}
                        </div>

                        {Array.isArray(p.tags) && p.tags.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {p.tags.slice(0, 4).map((t) => (
                              <span key={t} className="rounded-lg bg-[#F7F6F2] border border-slate-200/70 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* HeyLane Action Buttons */}
                      <div className="mt-3 pt-2 flex flex-wrap items-center gap-2">
                        {p.phone && (
                          <a
                            href={`tel:${p.phone}`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-[#0D503C]/25 bg-[#ECF5F1] px-3.5 py-2 text-xs font-bold text-[#0D503C] hover:bg-[#DFEFE8] transition"
                          >
                            <Phone className="h-3.5 w-3.5" /> {p.phone}
                          </a>
                        )}
                        <Link
                          to={`/place/${p.slug}`}
                          className="inline-flex items-center justify-center rounded-xl bg-[#0D503C] px-4 py-2 text-xs font-bold text-white hover:bg-[#083B2C] shadow-xs transition"
                        >
                          View Details
                        </Link>
                        {waUrl && (
                          <a
                            href={waUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#0D503C]/40 transition"
                          >
                            <MessageCircle className="h-3.5 w-3.5 text-[#0D503C]" /> WhatsApp
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {/* Right Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-[#0D503C]/15 bg-gradient-to-br from-[#0D503C] to-[#062E22] p-5 text-white shadow-sm">
              <h2 className="text-sm font-bold text-white">Own a Local Business?</h2>
              <p className="mt-1 text-xs text-emerald-100/90">
                List your café, hotel, salon or store on HeyLane to get discovered by local customers &amp; Google Search.
              </p>
              <Link
                to="/register-business"
                className="mt-3.5 block w-full rounded-xl bg-white py-2.5 text-center text-xs font-bold text-[#0D503C] hover:bg-emerald-50 transition"
              >
                Create Free Listing
              </Link>
            </div>

            {cities.length > 0 && (
              <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
                <h2 className="text-sm font-bold text-slate-900 mb-3">Popular Cities</h2>
                <div className="flex flex-wrap gap-2">
                  {cities.slice(0, 12).map((c) => (
                    <button
                      key={c.slug}
                      type="button"
                      onClick={() => navigate(`/in/${c.slug}`)}
                      className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                        city.toLowerCase() === c.name.toLowerCase()
                          ? 'border-[#0D503C] bg-[#ECF5F1] text-[#0D503C] font-semibold'
                          : 'border-slate-200 text-slate-700 hover:border-[#0D503C]/40'
                      }`}
                    >
                      {c.name} ({c.count})
                    </button>
                  ))}
                </div>
              </div>
            )}
          </aside>
        </div>
      </main>

      {/* Filter Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative ml-auto h-full w-80 max-w-[85vw] overflow-y-auto bg-white p-5 shadow-xl space-y-5">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-sm font-bold text-slate-900">All Filters</span>
              <button type="button" onClick={() => setMobileFiltersOpen(false)}>
                <X className="h-5 w-5 text-slate-500" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
              >
                {CATEGORIES.map((c) => (
                  <option key={c.key} value={c.key}>{c.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">Area / Locality</label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                placeholder="e.g. Patia"
                className="w-full rounded-md border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <label className="flex items-center justify-between text-xs font-bold text-slate-700">
              <span>Open Now</span>
              <input type="checkbox" checked={openOnly} onChange={(e) => setOpenOnly(e.target.checked)} />
            </label>
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(false)}
              className="w-full rounded-xl bg-[#0D503C] py-2.5 text-xs font-bold text-white hover:bg-[#083B2C] transition"
            >
              Show {meta.total} Results
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
