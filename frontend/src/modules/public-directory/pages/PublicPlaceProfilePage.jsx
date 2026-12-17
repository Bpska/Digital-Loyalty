import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  MapPin,
  Phone,
  Clock,
  Star,
  Share2,
  ArrowUpRight,
  CheckCircle2,
  MessageCircle,
  ChevronRight,
  Check,
} from 'lucide-react';
import { publicDirectoryApi } from '../api/publicDirectoryApi';

export default function PublicPlaceProfilePage() {
  const { slug } = useParams();
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState('overview');
  const [expandedHotelPhotos, setExpandedHotelPhotos] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    publicDirectoryApi
      .getPlaceBySlug(slug)
      .then((data) => {
        if (!active) return;
        setPlace(data);
        document.title = `${data.businessName} — ${data.category} in ${data.city || 'India'} | HeyLane`;
        const metaDesc = document.querySelector('meta[name="description"]') || document.createElement('meta');
        metaDesc.setAttribute('name', 'description');
        metaDesc.setAttribute(
          'content',
          data.about ||
            data.tagline ||
            `${data.businessName} (${data.category}) at ${data.address}. View hours, menu, services & Lane Vibe reviews on HeyLane.`,
        );
        if (!metaDesc.parentNode) document.head.appendChild(metaDesc);

        const existingLd = document.getElementById('heylane-place-jsonld');
        if (existingLd) existingLd.remove();
        if (data.jsonLd) {
          const script = document.createElement('script');
          script.id = 'heylane-place-jsonld';
          script.type = 'application/ld+json';
          script.textContent = JSON.stringify(data.jsonLd);
          document.head.appendChild(script);
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Business profile not found');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      document.getElementById('heylane-place-jsonld')?.remove();
    };
  }, [slug]);

  const handleShare = async () => {
    const shareUrl = window.location.href;
    const shareData = {
      title: place?.businessName || 'HeyLane Business',
      text: `${place?.businessName} — ${place?.address || ''}`,
      url: shareUrl,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
    } catch {
      // Fallback to clipboard
    }
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {}
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-sm text-slate-500">
        Loading business profile...
      </div>
    );
  }

  if (error || !place) {
    return (
      <div className="min-h-screen bg-white flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-lg font-bold text-slate-900">Business Profile Not Found</h1>
        <p className="mt-1 text-xs text-slate-500">{error}</p>
        <Link to="/directory" className="mt-4 rounded-xl bg-[#0D503C] px-4 py-2 text-xs font-bold text-white hover:bg-[#083B2C] transition">
          Browse Directory
        </Link>
      </div>
    );
  }

  const hotelCaptions = new Map((place.hotelHeroCaptions || []).map(caption => [caption.url, caption]));
  const photos = (place.coverPhotos || []).map(url => ({ src: publicDirectoryApi.resolveImage(url), caption: hotelCaptions.get(url) })).filter(photo => photo.src);
  const showAllHotelPhotos = expandedHotelPhotos === place.businessId;
  const mapsUrl =
    place.latitude && place.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address || place.businessName)}`;
  const cleanPhone = place.phone ? place.phone.replace(/\D/g, '') : '';
  const waUrl = cleanPhone ? `https://wa.me/${cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone}` : null;

  const menuByCategory = (place.menu || []).reduce((acc, item) => {
    const cat = item.categoryName || 'Menu';
    acc[cat] = acc[cat] || [];
    acc[cat].push(item);
    return acc;
  }, {});

  const hasCatalog =
    Object.keys(menuByCategory).length > 0 ||
    (place.salonServices || []).length > 0 ||
    (place.rooms || []).length > 0;

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-slate-900 pb-16">
      {/* Top Bar with Original HeyLane Logo */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5">
          <Link to="/directory" className="flex items-center">
            <img src="/logo-horizontal.svg" alt="HeyLane" className="h-8 w-auto object-contain" />
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/directory" className="text-xs font-semibold text-slate-700 hover:text-[#0D503C] px-2">
              All Places
            </Link>
            <Link to="/login" className="rounded-xl bg-[#0D503C] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#083B2C] transition">
              Business Login
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pt-4 space-y-4">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-1.5 text-xs text-slate-500">
          <Link to="/directory" className="hover:text-[#0D503C]">Directory</Link>
          {place.city && (
            <>
              <ChevronRight className="h-3.5 w-3.5" />
              <Link to={`/in/${place.city.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`} className="hover:text-[#0D503C]">
                {place.city}
              </Link>
            </>
          )}
          <ChevronRight className="h-3.5 w-3.5" />
          <span className="truncate font-medium text-slate-700">{place.businessName}</span>
        </nav>

        {place.hotelAnnouncement && <p className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-semibold text-amber-950">{place.hotelAnnouncement}</p>}
        {place.roomsFull && <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-900">This hotel has paused online room sales.</p>}

        {/* Justdial 4-Tile Photo Strip */}
        {photos.length > 0 && (
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 overflow-hidden rounded-xl bg-white p-1 border border-slate-200">
            {(showAllHotelPhotos ? photos : photos.slice(0, 4)).map(({ src, caption }, i) => (
              <div key={i} className="relative h-40 sm:h-52 overflow-hidden rounded-lg bg-slate-100">
                <img src={src} alt={`${place.businessName} ${i + 1}`} className="h-full w-full object-cover" />
                {caption && <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 to-transparent px-2 pb-2 pt-5 text-white">
                  {caption.title && <p className="text-sm font-semibold">{caption.title}</p>}
                  {caption.subtitle && <p className="text-xs">{caption.subtitle}</p>}
                </div>}
                {i === 3 && photos.length > 4 && !showAllHotelPhotos && (place.hotelHeroCaptions ? (
                  <button type="button" onClick={() => setExpandedHotelPhotos(place.businessId)} className="absolute right-2 top-2 rounded-md bg-black/80 px-2 py-1 text-xs font-bold text-white">Show all {photos.length} photos</button>
                ) : (
                  <div className="absolute inset-0 bg-black/55 flex items-center justify-center text-white text-sm font-bold">
                    +{photos.length - 4} More
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Business Header Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-slate-900">{place.businessName}</h1>
              <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs">
                {place.vibeScore > 0 && (
                  <span className="inline-flex items-center gap-1 rounded bg-[#007A3D] px-2 py-0.5 font-bold text-white">
                    {place.vibeScore} <Star className="h-3 w-3 fill-white" />
                  </span>
                )}
                {place.reviewCount > 0 && (
                  <span className="font-semibold text-slate-700">{place.reviewCount} Ratings</span>
                )}
                <span className="inline-flex items-center gap-1 font-semibold text-[#0D503C]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified
                </span>
                <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                  {place.category}
                </span>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  {place.address || place.city}
                </span>
                {place.isOpen !== null && (
                  <span className={place.isOpen ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'}>
                    {place.isOpen ? 'Open Now' : 'Closed'}
                  </span>
                )}
                {place.openingHours && (
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <Clock className="h-3.5 w-3.5" /> {place.openingHours}
                  </span>
                )}
              </div>

              {/* Action Buttons + Working Share */}
              <div className="mt-4 flex flex-wrap items-center gap-2.5">
                {place.phone && (
                  <a
                    href={`tel:${place.phone}`}
                    className="inline-flex items-center gap-1.5 rounded-md bg-[#007A3D] px-4 py-2 text-xs font-bold text-white hover:bg-[#006431]"
                  >
                    <Phone className="h-3.5 w-3.5" /> {place.phone}
                  </a>
                )}
                {waUrl && (
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-emerald-600"
                  >
                    <MessageCircle className="h-3.5 w-3.5 text-emerald-600" /> WhatsApp
                  </a>
                )}
                <a
                  href={mapsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#0D503C]"
                >
                  Directions <ArrowUpRight className="h-3.5 w-3.5" />
                </a>
                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:border-[#0D503C]"
                >
                  {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Share2 className="h-3.5 w-3.5" />}
                  {copied ? 'Link Copied!' : 'Share'}
                </button>
              </div>
            </div>
          </div>

          {/* Section Tabs */}
          <div className="mt-5 flex items-center gap-6 border-t border-slate-100 pt-3 text-xs font-bold overflow-x-auto">
            {[
              { id: 'overview', label: 'Overview' },
              ...(hasCatalog ? [{ id: 'catalog', label: place.businessType === 'HOTEL' ? 'Rooms' : place.businessType === 'SALON' ? 'Services' : 'Menu' }] : []),
              { id: 'quick-info', label: 'Quick Info' },
              { id: 'reviews', label: `Reviews (${place.reviewCount})` },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setActiveTab(t.id);
                  document.getElementById(t.id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
                className={`pb-2 border-b-2 whitespace-nowrap ${
                  activeTab === t.id
                    ? 'border-[#0D503C] text-[#0D503C]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </section>

        {/* 2-Column Body */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            {place.about && (
              <section id="overview" className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900 mb-2">About {place.businessName}</h2>
                <p className="text-sm leading-relaxed text-slate-600">{place.about}</p>
              </section>
            )}

            {/* Menu */}
            {Object.keys(menuByCategory).length > 0 && (
              <section id="catalog" className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
                <h2 className="text-base font-bold text-slate-900">Menu</h2>
                {Object.entries(menuByCategory).map(([cat, items]) => (
                  <div key={cat}>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">{cat}</h3>
                    <div className="divide-y divide-slate-100 border-t border-b border-slate-100">
                      {items.map((item) => (
                        <div key={item.id} className="flex items-center justify-between py-2.5 text-sm">
                          <span className="font-medium text-slate-800">{item.name}</span>
                          <span className="font-bold text-slate-900">₹{item.price}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </section>
            )}

            {/* Salon Services */}
            {(place.salonServices || []).length > 0 && (
              <section id="catalog" className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900 mb-3">Services</h2>
                <div className="divide-y divide-slate-100 border-t border-slate-100">
                  {place.salonServices.map((s) => (
                    <div key={s.id} className="py-3 flex items-center justify-between gap-3">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{s.name}</div>
                        <div className="text-xs text-slate-500">{s.category} · {s.durationMinutes} min</div>
                      </div>
                      <div className="text-sm font-bold text-slate-900">₹{s.offerPrice || s.price}</div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Hotel Rooms */}
            {(place.rooms || []).length > 0 && (
              <section id="catalog" className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-base font-bold text-slate-900 mb-4">Rooms &amp; Rates</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {place.rooms.map((r) => (
                    <div key={r.id} className="overflow-hidden rounded-lg border border-slate-200">
                      {r.images?.[0] && (
                        <img src={publicDirectoryApi.resolveImage(r.images[0])} alt={r.name} className="h-36 w-full object-cover" />
                      )}
                      <div className="p-3.5 flex items-start justify-between gap-3">
                        <div>
                          <div className="text-sm font-bold text-slate-900">{r.name}</div>
                          <div className="text-xs text-slate-500">{r.bedType} · {r.sizeSqft} sq.ft</div>
                        </div>
                        {r.pricePerNight > 0 && (
                          <div className="text-right shrink-0">
                            <div className="text-sm font-bold text-[#007A3D]">₹{r.pricePerNight}</div>
                            <div className="text-[11px] text-slate-500">/ night</div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Quick Info Grid */}
            <section id="quick-info" className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900 mb-3">Quick Info</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-bold text-slate-500 uppercase">Category</div>
                  <div className="mt-1 text-slate-900 font-medium">{place.category}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-500 uppercase">Opening Hours</div>
                  <div className="mt-1 text-slate-900 font-medium">{place.openingHours || 'Contact business'}</div>
                </div>
                {Array.isArray(place.tags) && place.tags.length > 0 && (
                  <div className="sm:col-span-2">
                    <div className="font-bold text-slate-500 uppercase mb-1.5">Amenities &amp; Highlights</div>
                    <div className="flex flex-wrap gap-1.5">
                      {place.tags.map((t) => (
                        <span key={t} className="rounded bg-slate-100 px-2.5 py-1 text-slate-700 font-medium">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </section>

            {/* Reviews */}
            <section id="reviews" className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900 mb-3">Lane Vibe Reviews</h2>
              {(place.reviews || []).length === 0 ? (
                <p className="text-xs text-slate-500">No guest reviews published yet.</p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {place.reviews.map((rev) => (
                    <div key={rev.id} className="py-3.5 first:pt-0 last:pb-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-slate-900">{rev.guestName}</span>
                        <span className="inline-flex items-center gap-1 rounded bg-[#007A3D] px-1.5 py-0.5 text-xs font-bold text-white">
                          {rev.rating} <Star className="h-3 w-3 fill-white" />
                        </span>
                      </div>
                      {rev.comment && <p className="mt-1.5 text-sm text-slate-600">{rev.comment}</p>}
                      {rev.reply && (
                        <div className="mt-2 rounded-md bg-slate-50 border border-slate-200 px-3 py-2 text-xs text-slate-700">
                          <strong>Owner reply:</strong> {rev.reply}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>

          {/* Right Contact & Address Card */}
          <aside className="lg:col-span-4 lg:sticky lg:top-20 rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <h2 className="text-base font-bold text-slate-900">Contact &amp; Address</h2>
            {place.phone && (
              <a href={`tel:${place.phone}`} className="flex items-center gap-2 text-sm font-bold text-[#0D503C] hover:underline">
                <Phone className="h-4 w-4" /> {place.phone}
              </a>
            )}
            <div className="border-t border-slate-100 pt-3">
              <div className="text-xs font-bold text-slate-500 uppercase mb-1">Address</div>
              <p className="text-xs text-slate-700 leading-relaxed">{place.address || place.city}</p>
            </div>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-800 hover:border-[#0D503C]"
            >
              Get Directions <ArrowUpRight className="h-4 w-4" />
            </a>
          </aside>
        </div>
      </main>
    </div>
  );
}
