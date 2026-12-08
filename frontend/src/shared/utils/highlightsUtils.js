const VIDEO_URL_RE = /\.(mp4|mov|webm)(\?|$)/i;

export function isPhotoHighlightCandidate(entry) {
  if (!entry) return false;
  if (typeof entry === 'string') {
    const url = entry.trim();
    return Boolean(url) && !VIDEO_URL_RE.test(url) && !url.startsWith('data:video/');
  }
  const kind = String(entry.kind || entry.tag || '').toUpperCase();
  if (kind === 'VIDEO') return false;
  const url = String(entry.url || '').trim();
  return Boolean(url) && !VIDEO_URL_RE.test(url) && !url.startsWith('data:video/');
}

export function extractPhotoUrls(mediaList = []) {
  return Array.from(
    new Set(
      (Array.isArray(mediaList) ? mediaList : [])
        .filter(isPhotoHighlightCandidate)
        .map((entry) => (typeof entry === 'string' ? entry.trim() : String(entry.url).trim()))
        .filter(Boolean),
    ),
  );
}
