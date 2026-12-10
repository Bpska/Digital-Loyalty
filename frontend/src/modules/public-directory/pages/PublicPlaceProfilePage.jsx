import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Phone, Clock, Star, Share2, ExternalLink, CheckCircle2 } from 'lucide-react';
import { publicDirectoryApi } from '../api/publicDirectoryApi';

export default function PublicPlaceProfilePage() {
  const { slug } = useParams();
  const [place, setPlace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
          data.about || data.tagline || `${data.businessName} (${data.category}) at ${data.address}. View hours, menu, services & Lane Vibe reviews on HeyLane.`,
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

  if (loading) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex items-center justify-center text-sm font-semibold text-slate-500">
        Loading business profile...
      </div>
    );
  }

  if (error || !place) {
    return (
      <div className="min-h-screen bg-[#F7FAF8] flex flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-bold text-slate-900">Business Profile Not Found</h1>
        <p className="mt-1 text-sm text-slate-500">{error}</p>
        <Link to="/directory" className="mt-4 rounded-xl bg-[#007A61] px-4 py-2 text-xs font-bold text-white">
          Browse HeyLane Directory
        </Link>
      </div>
    );
  }

  const photos = (place.coverPhotos || []).map((u) => publicDirectoryApi.resolveImage(u)).filter(Boolean);
  const mapsUrl =
    place.latitude && place.longitude
      ? `https://www.google.com/maps/search/?api=1&query=${place.latitude},${place.longitude}`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address || place.businessName)}`;

  const menuByCategory = (place.menu || []).reduce((acc, item) => {
    const cat = item.categoryName || 'Menu';
    acc[cat] = acc[cat] || [];
    acc[cat].push(item);
    return acc;
  }, {});

  return (
    <div className="min-h-screen bg-[#F7FAF8] text-slate-900 pb-16">
      <header className="sticky top-0 z-30 border-b border-emerald-900/10 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3">
          <Link to="/directory" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#007A61]">
            <ArrowLeft className="h-4 w-4" /> All Places
          </Link>
          <button
            type="button"
            onClick={() => navigator.share?.({ title: place.businessName, url: window.location.href }).catch(() => navigator.clipboard?.writeText(window.location.href))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:border-[#007A61]"
          >
            <Share2 className="h-3.5 w-3.5" /> Share
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 pt-6 space-y-6">
        {/* Hero Gallery */}
        {photos.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 overflow-hidden rounded-2xl">
            <img src={photos[0]} alt={place.businessName} className="md:col-span-2 h-64 sm:h-80 w-full object-cover rounded-2xl" />
            {photos.length > 1 && (
              <div className="grid grid-cols-2 md:grid-cols-1 gap-3">
                {photos.slice(1, 3).map((src, i) => (
                  <img key={i} src={src} alt={`${place.businessName} ${i + 2}`} className="h-32 sm:h-[154px] w-full object-cover rounded-2xl" />
                ))}
              </div>
            )}
          </div>
        )}

        {/* Business Overview Card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-[11px] font-bold uppercase text-[#007A61]">
                  {place.category}
                </span>
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#007A61]">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Verified on HeyLane
                </span>
                {place.isOpen !== null && (
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${place.isOpen ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'}`}>
                    {place.isOpen ? 'Open Now' : 'Closed'}
                  </span>
                )}
              </div>
              <h1 className="mt-2 text-2xl sm:text-3xl font-black text-slate-900">{place.businessName}</h1>
              {place.tagline && <p className="mt-1 text-sm text-slate-600">{place.tagline}</p>}
            </div>

            {place.vibeScore > 0 && (
              <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-center">
                <div className="inline-flex items-center gap-1 text-xl font-black text-amber-700">
                  <Star className="h-5 w-5 fill-amber-500 text-amber-500" />
                  {place.vibeScore}
                </div>
                <div className="text-[11px] font-semibold text-amber-800">{place.reviewCount} Lane Vibe reviews</div>
              </div>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm text-slate-700">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 mt-0.5 text-[#007A61] shrink-0" />
              <span>{place.address || place.city}</span>
            </div>
            {place.openingHours && (
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-[#007A61] shrink-0" />
                <span>{place.openingHours}</span>
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap gap-3">
            {place.phone && (
              <a
                href={`tel:${place.phone}`}
                className="inline-flex items-center gap-2 rounded-xl bg-[#007A61] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#00634E]"
              >
                <Phone className="h-4 w-4" /> Call {place.phone}
              </a>
            )}
            <a
              href={mapsUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-800 hover:border-[#007A61]"
            >
              <ExternalLink className="h-4 w-4" /> Get Directions
            </a>
          </div>

          {place.about && (
            <p className="mt-5 border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-600">{place.about}</p>
          )}
        </section>

        {/* Cafe / Restaurant Menu */}
        {Object.keys(menuByCategory).length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
            <h2 className="text-lg font-extrabold text-slate-900">Menu</h2>
            {Object.entries(menuByCategory).map(([cat, items]) => (
              <div key={cat}>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#007A61] mb-2.5">{cat}</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-slate-50 px-3.5 py-2.5">
                      <span className="text-sm font-semibold text-slate-800">{item.name}</span>
                      <span className="text-sm font-bold text-[#007A61]">₹{item.price}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </section>
        )}

        {/* Salon Services */}
        {(place.salonServices || []).length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">Services</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {place.salonServices.map((s) => (
                <div key={s.id} className="rounded-xl border border-slate-100 bg-slate-50 p-3.5 flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-bold text-slate-900">{s.name}</div>
                    <div className="text-xs text-slate-500">{s.category} · {s.durationMinutes} min</div>
                  </div>
                  <div className="text-sm font-extrabold text-[#007A61]">₹{s.offerPrice || s.price}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Hotel Rooms */}
        {(place.rooms || []).length > 0 && (
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="text-lg font-extrabold text-slate-900 mb-4">Rooms &amp; Stays</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {place.rooms.map((r) => (
                <div key={r.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white">
                  {r.images?.[0] && (
                    <img src={publicDirectoryApi.resolveImage(r.images[0])} alt={r.name} className="h-40 w-full object-cover" />
                  )}
                  <div className="p-4 flex items-start justify-between gap-3">
                    <div>
                      <div className="text-base font-bold text-slate-900">{r.name}</div>
                      <div className="text-xs text-slate-500">{r.bedType} · {r.sizeSqft} sq.ft</div>
                      {r.description && <p className="mt-1 text-xs text-slate-600 line-clamp-2">{r.description}</p>}
                    </div>
                    {r.pricePerNight > 0 && (
                      <div className="text-right shrink-0">
                        <div className="text-base font-extrabold text-[#007A61]">₹{r.pricePerNight}</div>
                        <div className="text-[11px] text-slate-500">/ night</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Lane Vibe Reviews */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-extrabold text-slate-900 mb-4">Lane Vibe Reviews</h2>
          {(place.reviews || []).length === 0 ? (
            <p className="text-sm text-slate-500">No guest reviews published yet.</p>
          ) : (
            <div className="space-y-3">
              {place.reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-slate-100 bg-slate-50 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">{rev.guestName}</span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700">
                      <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" /> {rev.rating}
                    </span>
                  </div>
                  {rev.comment && <p className="mt-1.5 text-sm text-slate-700">{rev.comment}</p>}
                  {rev.reply && (
                    <div className="mt-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-900">
                      <strong>Owner reply:</strong> {rev.reply}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
