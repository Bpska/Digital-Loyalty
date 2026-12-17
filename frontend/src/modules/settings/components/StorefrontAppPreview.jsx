import React, { useEffect, useState } from 'react';
import BranchImage from '@/shared/components/BranchImage';
import { Camera, ChevronLeft, Heart, Share2, MapPin, Clock, MessageSquare, Navigation, Star, Ticket, Phone, Home, Search, User } from 'lucide-react';
import { getImageUrl } from '@/core/api/httpClient';
import { validCoordinates } from './BusinessLocationPicker';
import MobileBusinessAppPreview from './MobileBusinessAppPreview';
import { formatHoursRangeByMode, normalizeTimeFormat } from '../utils/businessHoursTime';
import { getFacilityIconComponent, resolveFacilityIconKey } from '../utils/facilityIcons';

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function todayStatus(hours, now, mode = '12h') {
  const today = hours?.[DAYS[now.getDay()]];
  const yesterday = hours?.[DAYS[(now.getDay() + 6) % 7]];
  const minutes = now.getHours() * 60 + now.getMinutes();
  const value = (time) => { const [h, m] = String(time || '').split(':').map(Number); return h * 60 + m; };
  const overnight = yesterday && !yesterday.closed && value(yesterday.close) < value(yesterday.open) && minutes < value(yesterday.close);
  const open = overnight || (today && !today.closed && (value(today.close) < value(today.open) ? minutes >= value(today.open) : minutes >= value(today.open) && minutes < value(today.close)));
  return { open, label: formatHoursRangeByMode(today, mode) };
}

function StorefrontAppPreview({ data, category, vibeData }) {
  const isHotel = /HOTEL|STAY|RESORT|LODGE|HOSTEL|CAFE|CAF?|RESTAURANT|DINING|BAKERY|COFFEE|SALON|SPA|BEAUTY|BARBER|PARLOUR/i.test(category || '');
  const [photo, setPhoto] = useState(0);
  const [saved, setSaved] = useState(false);
  const [now, setNow] = useState(new Date());
  const [hoursOpen, setHoursOpen] = useState(false);
  const photos = data.coverPhotos || [];
  useEffect(() => { const timer = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(timer); }, []);
  useEffect(() => { if (photos.length < 2) return; const timer = setInterval(() => setPhoto((index) => (index + 1) % photos.length), 5000); return () => clearInterval(timer); }, [photos.length]);
  const index = photo % Math.max(photos.length, 1);
  const timeFormat = normalizeTimeFormat(data.openingHoursTimeFormat || data.timeFormat);
  const status = todayStatus(data.openingHours, now, timeFormat);
  const address = [data.addressLine1, data.addressLine2, data.city, data.state, data.postalCode].filter(Boolean).join(', ');
  const hasPin = validCoordinates(data.latitude, data.longitude);
  const mapQuery = hasPin ? `${data.latitude},${data.longitude}` : address;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(mapQuery)}`;
  const reviews = vibeData?.reviews || [];
  const policies = [
    ...(data.cancellationPolicy ? [{ title: category?.match(/SALON|SPA|BEAUTY/i) ? 'Reschedule & Cancellation' : 'Cancellation Policy', description: data.cancellationPolicy }] : []),
    ...(data.idRequirement ? [{ title: category?.match(/SALON|SPA|BEAUTY/i) ? 'Late Arrival Grace Period' : 'Requirements', description: data.idRequirement }] : []),
    ...(data.houseRules ? [{ title: 'Guidelines', description: data.houseRules }] : []),
    ...(data.policies || []).filter((policy) => policy.title || policy.description),
  ];
  const share = async () => {
    const url = hasPin || address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}` : window.location.href;
    try { if (navigator.share) await navigator.share({ title: data.name, url }); else if (navigator.clipboard) await navigator.clipboard.writeText(url); } catch { /* Share dismissed. */ }
  };
  return <div role="region" aria-label="Customer app preview" className="mx-auto w-full max-w-[390px] overflow-hidden rounded-[2.5rem] border-[7px] border-[#0B3328] bg-[#F4F3EE] text-[#0D1714] shadow-2xl">
    <div className="flex h-8 items-center justify-between bg-[#0B3328] px-5 text-xs font-semibold text-white"><span>{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span><span>HeyLane</span></div>
    <div className="no-scrollbar relative max-h-[720px] overflow-y-auto">
      <div className="relative h-[420px] bg-[#1B4237]">
        {photos[index] ? <BranchImage src={photos[index]} alt={`${data.name || 'Business'} photo ${index + 1}`} className="h-full w-full object-cover" /> : <div className="flex h-full items-center justify-center text-white/50"><Camera className="h-16 w-16" /></div>}
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-black/25" />
        <div className="absolute left-4 right-4 top-4 flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white backdrop-blur"><ChevronLeft className="h-5 w-5" /></span>
          <div className="flex gap-2"><button type="button" aria-label="Share business location" onClick={share} className="rounded-full bg-white/20 p-2 text-white backdrop-blur"><Share2 className="h-5 w-5" /></button><button type="button" aria-label="Save business in preview" aria-pressed={saved} onClick={() => setSaved(!saved)} className="rounded-full bg-white/20 p-2 text-white backdrop-blur"><Heart className={`h-5 w-5 ${saved ? 'fill-amber-400 text-amber-400' : ''}`} /></button></div>
        </div>
        <div className="absolute bottom-14 left-5 right-5 text-white">
          <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/20 px-3 py-1 text-xs font-semibold uppercase tracking-wider">{data.logoUrl && <img src={getImageUrl(data.logoUrl)} alt="Business logo" className="h-5 w-5 rounded-full object-cover" />}{category || 'Business'}{data.city ? ` · ${data.city}` : ''}</div>
          <h2 className="break-words text-[36px] font-extrabold leading-[1.05] tracking-tight">{data.name || 'Your business name'}</h2>
          {data.tagline && <p className="mt-2 text-sm text-white/90">{data.tagline}</p>}
          {photos.length > 1 && <div className="mt-4 flex gap-1.5">{photos.map((_, i) => <button type="button" key={i} aria-label={`Show photo ${i + 1}`} aria-pressed={index === i} onClick={() => setPhoto(i)} className={`h-2 rounded-full ${index === i ? 'w-6 bg-white' : 'w-2 bg-white/45'}`} />)}</div>}
        </div>
      </div>
      <div className="relative mx-4 -mt-9 grid grid-cols-3 divide-x divide-[#0B3328]/10 rounded-3xl border border-white bg-gradient-to-br from-white to-[#E3F0EA] px-1 py-4 text-center shadow-lg">
        <a href={directions} target="_blank" rel="noreferrer" className="px-1 text-sm font-bold"><Navigation className="mx-auto mb-1 h-4 w-4 text-[#007F5F]" />Directions<span className="block text-xs font-normal text-slate-500">{hasPin ? 'Tap map' : 'Set location'}</span></a>
        <button type="button" onClick={() => setHoursOpen(!hoursOpen)} aria-expanded={hoursOpen} className="px-1 text-sm font-bold text-[#00654B]"><Clock className="mx-auto mb-1 h-4 w-4" />{status.open ? 'Open' : 'Closed'}<span className="block text-xs font-normal text-slate-500">{status.label}</span></button>
        <div className="px-1 text-sm font-bold"><Ticket className="mx-auto mb-1 h-4 w-4 text-[#6B4700]" />Points<span className="block text-xs font-normal text-slate-500">Member specific</span></div>
      </div>
      <div className="space-y-6 px-5 pb-5 pt-6">
        {hoursOpen && <div className="rounded-xl bg-white p-3">{Object.entries(data.openingHours || {}).map(([day, hours]) => <div key={day} className="flex justify-between py-1 text-sm"><span>{day}</span><span>{hours.closed ? 'Closed' : formatHoursRangeByMode(hours, timeFormat)}</span></div>)}</div>}
        {data.description && <section><h3 className="mb-2 text-lg font-bold">About {data.name}</h3><p className="whitespace-pre-wrap text-sm leading-relaxed text-[#3E4A45]">{data.description}</p></section>}
        {isHotel && <section className="grid grid-cols-2 gap-3 rounded-2xl border border-[#E3E1D9] bg-white p-4 text-sm"><div><p className="text-slate-500">Check-in</p><p className="mt-1 font-bold">{data.checkInTime || '14:00'}</p></div><div><p className="text-slate-500">Check-out</p><p className="mt-1 font-bold">{data.checkOutTime || '11:00'}</p></div></section>}
        {!!data.highlightPhotos?.length && <section><h3 className="mb-3 text-lg font-bold">Highlights</h3><div className="flex gap-3 overflow-x-auto">{data.highlightPhotos.map((url, i) => <img key={`${url}-${i}`} src={getImageUrl(url)} alt={`Highlight ${i + 1}`} className="h-36 w-44 shrink-0 rounded-2xl object-cover" />)}</div></section>}
        {!!data.facilities?.length && <section><h3 className="mb-3 text-lg font-bold">Facilities & amenities</h3><div className="flex flex-wrap gap-2">{data.facilities.map((item) => { const Icon = getFacilityIconComponent(resolveFacilityIconKey(item, data.facilityIcons)); return <span key={item} className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3E1D9] bg-white px-3 py-2 text-sm"><Icon className="h-4 w-4 text-[#0B4230]" />{item}</span>; })}</div></section>}
        <section><div className="mb-3 flex items-center justify-between"><h3 className="text-lg font-bold">Lane Vibe</h3><span className="rounded-full bg-[#E3F0EA] px-2 py-1 text-xs font-semibold text-[#007F5F]">{vibeData?.totalReviews ? `${Number(vibeData.overallScore || 0).toFixed(1)} · ${vibeData.totalReviews} Vibes` : '0 Vibes'}</span></div>
          <div className="flex flex-wrap gap-2">{data.tags?.map((tag) => <span key={tag} className="rounded-full bg-[#E3F0EA] px-3 py-1 text-xs">{tag}</span>)}</div>
          {reviews.length ? reviews.slice(0, 3).map((review, i) => <div key={review.id || i} className="mt-3 rounded-2xl bg-white p-3"><div className="flex justify-between text-sm font-semibold"><span>{review.guestName || 'Guest'}</span><span className="flex items-center gap-1"><Star className="h-3 w-3 text-amber-500" />{review.rating}</span></div>{review.comment && <p className="mt-1 text-sm text-slate-600">{review.comment}</p>}</div>) : <p className="mt-3 text-sm text-slate-500">No reviews yet.</p>}
        </section>
        {!!policies.length && <section><h3 className="mb-3 text-lg font-bold">{isHotel ? 'Hotel & Stay Policies' : category?.match(/SALON|SPA|BEAUTY/i) ? 'Salon & Appointment Policies' : 'Business policies'}</h3>{policies.map((policy, i) => <div key={i} className="mb-3 text-sm"><p className="font-semibold">{policy.title}</p><p className="whitespace-pre-wrap text-slate-600">{policy.description}</p></div>)}</section>}
        {data.offerText && <div className="flex gap-3 rounded-2xl bg-[#F5B321] p-4"><strong className="border-r border-dashed border-black/25 pr-3">{data.offerPrice}</strong><span className="text-sm font-semibold">{data.offerText}</span></div>}
        <section><h3 className="mb-3 text-lg font-bold">Getting there</h3>{hasPin && <iframe title="Business location preview" src={`https://maps.google.com/maps?q=${encodeURIComponent(mapQuery)}&z=16&output=embed`} className="mb-3 h-40 w-full rounded-2xl border-0" loading="lazy" />}
          <p className="flex gap-2 text-sm text-slate-600"><MapPin className="h-4 w-4 shrink-0" />{address || 'Add your business address'}</p><p className="mt-3 flex gap-2 text-sm"><Clock className="h-4 w-4" />{status.label}</p>{data.phone && <a className="mt-3 flex gap-2 text-sm" href={`tel:${data.phone}`}><Phone className="h-4 w-4" />{data.phone}</a>}
        </section>
      </div>
      <div className="sticky bottom-0 space-y-2 bg-[#F4F3EE]/95 px-3 py-3 backdrop-blur">
        <div className="flex gap-2 rounded-full border border-[#0B3328]/10 bg-white/80 p-1.5 shadow-lg"><span className="flex min-w-0 flex-1 items-center justify-center gap-2 rounded-full bg-[#007F5F] px-3 py-3 text-sm font-semibold text-white"><MessageSquare className="h-4 w-4 shrink-0" /><span className="truncate">Message {data.name}</span></span><a href={directions} target="_blank" rel="noreferrer" aria-label="Get directions" className="rounded-full bg-[#0B3328] p-3 text-[#F5B321]"><Navigation className="h-5 w-5" /></a></div>
        <div className="flex justify-around rounded-full bg-[#0B3328] py-3 text-white/80">{[Home, Search, Ticket, MessageSquare, User].map((Icon, i) => <Icon key={i} className="h-5 w-5" />)}</div>
      </div>
    </div>
  </div>;
}

export default function BusinessAppPreview(props) {
  return /HOTEL|STAY|RESORT|LODGE|HOSTEL|CAFE|CAFÉ|RESTAURANT|DINING|BAKERY|COFFEE|EATERY|TEA|FOOD|SALON|SPA|BEAUTY|BARBER|PARLOUR|WELLNESS/i.test(props.category || '')
    ? <MobileBusinessAppPreview {...props} />
    : <StorefrontAppPreview {...props} />;
}
