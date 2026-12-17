// Keep uploaded images and explicit URLs on encrypted transport on HTTPS pages.
// A saved URL to this deployment's old HTTP upload/API port uses its HTTPS proxy.
export function transportUrl(value, location) {
  if (typeof value !== 'string' || location?.protocol !== 'https:') return value;
  if (!/^http:\/\//i.test(value)) return value;
  let url;
  try { url = new URL(value); }
  catch { return value.replace(/^http:/i, 'https:'); }
  if (url.hostname === location.hostname && /^\/(?:uploads|api)(?:\/|$)/.test(url.pathname)) {
    return `${url.pathname}${url.search}${url.hash}`;
  }
  url.protocol = 'https:';
  return url.href;
}
