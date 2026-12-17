export function privateHotelMediaEndpoint(media) {
  const value = media?.url || media?.key || '';
  let path;
  try { path = new URL(value, 'http://local.invalid').pathname; } catch { return null; }
  if (!/^\/uploads\/hotel\//i.test(path)) return null;
  if (!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(media?.id || '')) return false;
  return `/business/hotel/private-media/${media.id}`;
}

export async function loadPrivateHotelMedia(client, endpoint, signal) {
  // Uses the existing bearer interceptor and token-refresh flow. Tokens are
  // never placed in image URLs, query parameters, object URLs or browser logs.
  const result = await client.get(endpoint, { responseType: 'blob', signal });
  const blob = result?.data ?? result;
  if (!(blob instanceof Blob) || !blob.size) throw new Error('Hotel media could not be loaded');
  return blob;
}
