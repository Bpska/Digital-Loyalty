import { z } from 'zod';

/**
 * Environment configuration schema.
 * Validates and exposes type-safe, frozen configuration parameters.
 */
const envSchema = z.object({
  MODE: z.string().default('development'),
  DEV: z.boolean().default(true),
  PROD: z.boolean().default(false),
  VITE_API_URL: z
    .string()
    .default('/api/v1')
    .transform((url) => (url ? url.trim().replace(/\/+$/, '') : '/api/v1')),
  VITE_MARKETING_SITE_URL: z
    .string()
    .optional()
    .transform((val) => (val ? val.trim().replace(/\/+$/, '') : '')),
});

function getRawEnv() {
  const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  let defaultApiUrl = '/api/v1';
  if (typeof window !== 'undefined' && (window.location.hostname === 'app.heylane.in' || window.location.hostname === 'app.heylane.com')) {
    // On production frontend subdomain, default to dedicated API subdomain
    defaultApiUrl = metaEnv.VITE_API_URL || 'https://api.heylane.in/api/v1';
  }
  return {
    MODE: metaEnv.MODE || 'development',
    DEV: Boolean(metaEnv.DEV),
    PROD: Boolean(metaEnv.PROD),
    VITE_API_URL: metaEnv.VITE_API_URL || defaultApiUrl,
    VITE_MARKETING_SITE_URL: metaEnv.VITE_MARKETING_SITE_URL || '',
  };
}

function parseEnv() {
  const raw = getRawEnv();
  const result = envSchema.safeParse(raw);

  if (!result.success) {
    console.error('❌ Environment configuration validation failed:', result.error.format());
    // In dev or non-strict environments, fallback to raw defaults rather than crashing the browser
    return Object.freeze(raw);
  }

  return Object.freeze(result.data);
}

export const ENV = parseEnv();
export default ENV;
