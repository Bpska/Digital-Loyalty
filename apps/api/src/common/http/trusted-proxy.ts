import { isIP } from 'node:net';

// Only deployment-owned reverse proxy networks may supply forwarded headers.
// Direct local development does not need to trust any forwarded headers.
export function trustedProxyConfig(value = ''): false | string[] {
  if (!value.trim()) return false;
  const addresses = value.split(',').map(part => part.trim());
  for (const address of addresses) {
    if (['loopback', 'linklocal', 'uniquelocal'].includes(address)) continue;
    const [ip, mask, extra] = address.split('/');
    const version = isIP(ip ?? '');
    if (!version || extra !== undefined || (mask !== undefined && (!/^\d+$/.test(mask) || Number(mask) > (version === 4 ? 32 : 128)))) {
      throw new Error('TRUSTED_PROXY_CIDRS must contain proxy IP addresses, CIDRs, or named private ranges.');
    }
  }
  return addresses;
}
