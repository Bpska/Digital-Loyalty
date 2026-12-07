import React, { useRef, useState } from 'react';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { getImageUrl } from '@/core/api/httpClient';
import { salonServiceService } from '../services/salonServiceService';

export function ServiceMediaGallery({ media = [], compact = false }) {
  if (!media.length) return null;
  return <div className={`flex gap-3 overflow-x-auto ${compact ? 'pb-2' : 'pb-3'}`} aria-label="Service photos and videos">
    {media.map((asset, i) => <div key={`${asset.url}-${i}`} className={`shrink-0 overflow-hidden rounded-xl bg-slate-100 ${compact ? 'h-36 w-48' : 'h-52 w-72'}`}>
      {asset.kind === 'VIDEO'
        ? <video src={getImageUrl(asset.url)} controls playsInline preload="metadata" aria-label={asset.name || 'Service video'} className="h-full w-full object-contain" />
        : <img src={getImageUrl(asset.url)} alt={asset.name || `Service photo ${i + 1}`} loading="lazy" className="h-full w-full object-cover" />}
    </div>)}
  </div>;
}

export function ServiceMediaEditor({ value = [], onChange, onBusyChange, disabled = false }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function upload(event) {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (!files.length) return;
    setError('');
    if (value.length + files.length > 10) { setError('Add up to 10 photos and videos per service.'); return; }
    for (const file of files) {
      const video = ['video/mp4', 'video/webm'].includes(file.type);
      if (!video && !['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) { setError('Choose PNG, JPEG, WebP, MP4 or WebM files.'); return; }
      if (file.size > (video ? 25 : 5) * 1024 * 1024) { setError(`${file.name}: photos can be up to 5 MB and videos up to 25 MB.`); return; }
    }
    setBusy(true); onBusyChange?.(true);
    const next = [...value];
    try {
      for (const file of files) {
        const saved = await salonServiceService.uploadMedia(file);
        if (!saved?.url) throw new Error('The upload was not confirmed. Try again.');
        next.push(saved); onChange([...next]);
      }
    } catch (err) { setError(err.message || 'Upload failed. Please try again.'); }
    finally { setBusy(false); onBusyChange?.(false); }
  }
  return <div className="space-y-3">
    <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold text-slate-900">Service photos & videos</h3><p className="mt-1 text-sm text-slate-500">Up to 10 files · photos 5 MB · videos 25 MB</p></div>
      <button type="button" disabled={busy || disabled || value.length >= 10} onClick={() => input.current?.click()} className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800 disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}{busy ? 'Uploading…' : 'Upload files'}</button>
    </div>
    <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,video/mp4,video/webm" multiple onChange={upload} className="sr-only" aria-label="Upload service photos and videos" disabled={busy || disabled} />
    {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
    {busy && <p role="status" className="text-sm text-emerald-700">Uploading files. Please wait before saving.</p>}
    {!!value.length && <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{value.map((asset, i) => <div key={`${asset.url}-${i}`} className="relative rounded-xl border border-slate-200 p-2">
      {asset.kind === 'VIDEO' ? <video src={getImageUrl(asset.url)} controls playsInline preload="metadata" className="h-28 w-full rounded-lg bg-slate-100 object-contain" /> : <img src={getImageUrl(asset.url)} alt={asset.name || 'Service photo'} className="h-28 w-full rounded-lg object-cover" />}
      <p className="mt-2 truncate text-xs text-slate-500">{asset.name || `File ${i + 1}`}</p>
      <button type="button" disabled={busy || disabled} onClick={() => onChange(value.filter((_, index) => index !== i))} aria-label={`Remove ${asset.name || 'file'}`} className="absolute right-1 top-1 rounded-full border bg-white p-1.5 text-slate-700 shadow-sm disabled:opacity-40"><X className="h-4 w-4" /></button>
    </div>)}</div>}
    <p className="text-xs text-slate-500">Save the service to publish these files to customers.</p>
  </div>;
}
