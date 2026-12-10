import { getImageUrl } from '@/shared/api/client';

const API_BASE = (import.meta.env.VITE_API_URL || '/api/v1').replace(/\/+$/, '');

async function publicGet(path) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`Request failed (${res.status})`);
  }
  return res.json();
}

export const publicDirectoryApi = {
  listPlaces(params = {}) {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== null && String(v).trim() !== '') {
        qs.set(k, String(v).trim());
      }
    });
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return publicGet(`/public/places${suffix}`);
  },
  getCities() {
    return publicGet('/public/directory/cities');
  },
  getPlaceBySlug(slug) {
    return publicGet(`/public/places/${encodeURIComponent(slug)}`);
  },
  resolveImage(url) {
    return url ? getImageUrl(url) : '';
  },
};
