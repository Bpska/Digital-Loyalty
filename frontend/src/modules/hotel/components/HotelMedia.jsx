import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { httpClient, getImageUrl, getAuthAccessToken } from '@/core/api/httpClient';
import { useAuthStore } from '@/shared/store/authStore';
import { loadPrivateHotelMedia, privateHotelMediaEndpoint } from '../utils/privateMedia';

function MediaSource({ media, className, alt = 'Hotel photo', video = false, ...props }) {
  const value = media?.previewUrl || media?.url || media?.key || '';
  const endpoint = media?.previewUrl ? null : privateHotelMediaEndpoint(media);
  const [source, setSource] = useState(() => endpoint === null && value ? /^(blob:|data:)/i.test(value) ? value : getImageUrl(value) : '');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!endpoint || !getAuthAccessToken()) return;
    const controller = new AbortController();
    let active = true; let objectUrl;
    loadPrivateHotelMedia(httpClient, endpoint, controller.signal).then(blob => {
      if (!active) return;
      objectUrl = URL.createObjectURL(blob); setSource(objectUrl);
    }).catch(() => { if (active) setFailed(true); });
    return () => { active = false; controller.abort(); if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [endpoint]);
  if (!source || failed) return <span role="img" aria-label={`${alt} unavailable`} className={`hotel-media-placeholder inline-flex items-center justify-center bg-slate-100 text-slate-400 ${className || ''}`}><ImageIcon className="h-8 w-8" aria-hidden="true" /></span>;
  return video ? <video {...props} src={source} className={className} onError={() => setFailed(true)} /> : <img {...props} src={source} alt={alt} className={className} onError={() => setFailed(true)} />;
}

export default function HotelMedia(props) {
  // Scope object URLs to the signed-in account and selected business. Cleanup
  // aborts stale reads and releases blobs when either changes or the card leaves.
  const scope = useAuthStore(state => `${state.user?.id || ''}:${state.user?.businessId || state.user?.business?.id || ''}:${state.accessToken || ''}`);
  const media = props.media;
  return <MediaSource key={`${scope}:${media?.id || ''}:${media?.previewUrl || media?.url || media?.key || ''}`} {...props} />;
}
