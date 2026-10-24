const configuredSystemAppUrl = (import.meta.env.VITE_SYSTEM_APP_URL || '').trim().replace(/\/+$/, '');

const systemAppOrigin = configuredSystemAppUrl || (import.meta.env.DEV ? 'http://localhost:3000' : '');

export function systemAppUrl(path) {
  if (!path || /^https?:\/\//i.test(path)) return path;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return systemAppOrigin ? `${systemAppOrigin}${normalizedPath}` : normalizedPath;
}
