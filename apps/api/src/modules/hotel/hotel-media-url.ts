const HOTEL_UPLOAD_PATH_RE = /^\/uploads\/hotel\/[A-Za-z0-9_-]+\.[a-zA-Z0-9]+$/i;
const PRIVATE_HOTEL_MEDIA_TAG_RE = /^(kyc|id|passport|pan|aadhaar|document|private|internal|receipt|invoice)/i;

export function isPrivateHotelMediaTag(tag?: string | null): boolean {
  return Boolean(tag && PRIVATE_HOTEL_MEDIA_TAG_RE.test(tag.trim()));
}

export function publicHotelMediaUrl(assetId: string | null | undefined, url: unknown): string {
  const clean = typeof url === 'string' ? url.trim() : '';
  if (!clean) return '';
  if (assetId && HOTEL_UPLOAD_PATH_RE.test(clean)) {
    return `/api/v1/public/hotels/media/${assetId}`;
  }
  return clean;
}
