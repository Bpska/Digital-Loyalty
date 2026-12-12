import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, RefreshCw } from 'lucide-react';
import { httpClient, getImageUrl } from '@/core/api/httpClient';
import { MOBILE_PREVIEW_CHANNEL, createBusinessPreviewBridge, mobilePreviewPayload, previewBusinessCategory } from '../utils/mobilePreviewBridge';
import { createSecureId } from '@/shared/utils/secureId';

const sourceImage = value => {
  if (!value || /^(data:|blob:|https?:)/i.test(value)) return value;
  return new URL(getImageUrl(value), window.location.origin).href;
};

export default function MobileBusinessAppPreview(props) {
  const businessLabel = { HOTEL: 'Hotel', CAFE: 'Café', SALON: 'Salon' }[previewBusinessCategory(props.category)];
  const frame = useRef(null); const viewport = useRef(null); const ready = useRef(false);
  const context = useRef(props); context.current = props;
  const [instance] = useState(createSecureId);
  const [build, setBuild] = useState(null); const [status, setStatus] = useState('loading');
  const [appReady, setAppReady] = useState(false); const [scale, setScale] = useState(1);
  const [retryAttempt, setRetryAttempt] = useState(0);
  const [notice, setNotice] = useState(''); const [link, setLink] = useState(null);
  const revision = useRef(0);
  const bridge = useRef(null);
  if (!bridge.current) bridge.current = createBusinessPreviewBridge({ getContext: () => context.current, request: (url, options = {}) => httpClient.request({ url, method: 'GET', ...options }), imageUrl: sourceImage, notify: setNotice });
  const post = useCallback(body => frame.current?.contentWindow?.postMessage(JSON.stringify({ channel: MOBILE_PREVIEW_CHANNEL, instance, ...body }), window.location.origin), [instance]);
  const sendDraft = useCallback(() => post({ type: 'draft', revision: ++revision.current, payload: mobilePreviewPayload(context.current, sourceImage) }), [post]);

  useEffect(() => {
    let alive = true; let timer;
    async function poll(retry = false) {
      try {
        const url = import.meta.env.DEV ? `/__mobile-preview/status${retry ? '?retry=1' : ''}` : '/mobile-preview/preview-build.json';
        const response = await fetch(url, { cache: 'no-store' });
        if (!response.ok) throw new Error('Preview is not available.');
        const value = await response.json(); if (!alive) return;
        const state = value.state || (value.revision ? 'ready' : 'building'); setStatus(state);
        if (state === 'ready') setBuild(old => old?.revision === value.revision ? old : value);
        else if (state !== 'error') timer = setTimeout(poll, 1500);
      } catch { if (alive) setStatus('error'); }
    }
    const update = () => { clearTimeout(timer); void poll(); };
    void poll(retryAttempt > 0); import.meta.hot?.on('mobile-preview:updated', update);
    return () => { alive = false; clearTimeout(timer); import.meta.hot?.off('mobile-preview:updated', update); };
  }, [retryAttempt]);

  useEffect(() => {
    const observer = new ResizeObserver(entries => { const width = entries[0]?.contentRect.width; if (width > 0) setScale(width / 390); });
    if (viewport.current) observer.observe(viewport.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => { ready.current = false; setAppReady(false); }, [build?.revision]);
  useEffect(() => { if (ready.current) sendDraft(); }, [props.data, props.businessId, props.branchId, props.category, props.vibeData, sendDraft]);
  useEffect(() => { setNotice(''); setLink(null); }, [props.businessId, props.branchId, props.category]);

  useEffect(() => {
    let alive = true;
    const onMessage = async event => {
      if (event.origin !== window.location.origin || event.source !== frame.current?.contentWindow || typeof event.data !== 'string') return;
      let message; try { message = JSON.parse(event.data); } catch { return; }
      if (message.channel !== MOBILE_PREVIEW_CHANNEL) return;
      if (message.type === 'ready') { ready.current = true; sendDraft(); return; }
      if (message.instance !== instance) return;
      if (message.type === 'rendered') { setAppReady(true); return; }
      if (message.type === 'request') {
        try { const result = await bridge.current(message); if (alive) post({ type: 'response', id: message.id, ok: true, data: result }); }
        catch (error) { if (alive) post({ type: 'response', id: message.id, ok: false, error: error.message || 'Preview request failed.' }); }
      }
      if (message.type === 'action') {
        if (message.action === 'back') { context.current.onClose?.(); return; }
        const payload = mobilePreviewPayload(context.current, sourceImage);
        const destination = payload.profile.latitude != null && payload.profile.longitude != null ? `${payload.profile.latitude},${payload.profile.longitude}` : payload.profile.address;
        if (message.action === 'directions') {
          const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`;
          window.open(url, '_blank', 'noopener,noreferrer'); setLink({ url, text: 'Open directions' });
        } else if (message.action === 'share') {
          const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
          try { if (navigator.share) await navigator.share({ title: payload.name, text: payload.profile.address, url }); else { await navigator.clipboard.writeText(url); setNotice('Hotel link copied.'); } }
          catch { setLink({ url, text: 'Open business location to share' }); }
        }
      }
    };
    window.addEventListener('message', onMessage);
    return () => { alive = false; window.removeEventListener('message', onMessage); };
  }, [instance, post, sendDraft]);

  const retry = () => {
    ready.current = false; setAppReady(false); setStatus('loading');
    setBuild(old => old ? { ...old, reload: Date.now() } : old); setRetryAttempt(value => value + 1);
  };
  return <div data-mobile-preview-ready={appReady ? 'true' : 'false'} className="mx-auto w-full max-w-[390px]">
    <div role="region" aria-label="Customer app preview" className="overflow-hidden rounded-[2.5rem] border-[7px] border-[#0B3328] bg-[#F4F3EE] shadow-2xl">
      <div ref={viewport} className="relative w-full overflow-hidden" style={{ height: 844 * scale }}>
        {build && <iframe key={`${build.revision}:${build.reload || ''}`} ref={frame} title={`${businessLabel} customer app preview`} src={`/mobile-preview/index.html?v=${encodeURIComponent(build.revision)}`} allow="clipboard-write; web-share; camera" className="absolute left-0 top-0 border-0" style={{ width: 390, height: 844, transform: `scale(${scale})`, transformOrigin: 'top left' }} />}
        {(!appReady || status === 'error') && <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#F4F3EE] p-6 text-center text-sm text-slate-600">
          {status === 'error' ? <><p>The app preview couldn’t load.</p><button type="button" onClick={retry} className="inline-flex items-center gap-2 rounded-xl border bg-white px-4 py-2"><RefreshCw size={15} />Retry preview</button></> : <><Loader2 className="h-6 w-6 animate-spin text-emerald-700" /><p>Preparing the app preview…</p></>}
        </div>}
      </div>
    </div>
    <p className="mt-2 text-center text-[10px] leading-relaxed text-slate-500">Live mobile app UI · Unsaved profile edits included. Preview orders, bookings, messages and reviews are not published.</p>
    {notice && <p role="status" className="mt-2 rounded-lg bg-emerald-50 p-2 text-xs text-emerald-800">{notice}</p>}
    {link && <a href={link.url} target="_blank" rel="noreferrer" className="mt-2 block text-center text-xs font-semibold text-emerald-700 underline">{link.text}</a>}
  </div>;
}
