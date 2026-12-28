import os from 'node:os';
import type { NextConfig } from 'next';

const audience = process.env.NEXT_PUBLIC_SITE_AUDIENCE ?? 'preview';

function localDevOrigins(): string[] {
  const ips = new Set<string>(['127.0.0.1', 'localhost']);
  for (const ifaces of Object.values(os.networkInterfaces())) {
    for (const addr of ifaces ?? []) {
      if (addr.family === 'IPv4' && addr.address) ips.add(addr.address);
    }
  }
  return [...ips];
}

const nextConfig: NextConfig = {
  output: 'export',
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_SITE_AUDIENCE: audience },
  allowedDevOrigins: localDevOrigins(),
  turbopack: { root: __dirname },
};

export default nextConfig;
