import { posix } from 'node:path';

// The static route receives a decoded path. Match its canonical directory,
// including encoded dot/slash variants, before any file can be served publicly.
export function isPrivateHotelUploadPath(path: string): boolean {
  const canonical = posix.normalize(path.replaceAll('\\', '/')).replace(/^\/+/, '');
  return /^hotel(?:\/|$)/i.test(canonical);
}
