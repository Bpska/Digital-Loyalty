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

const FORBIDDEN_CLIENT_SECRET_KEY = /(SECRET|PRIVATE_KEY|SMTP_PASS|DATABASE_URL|ACCESS_SECRET)/i;

function getRawEnv() {
  const metaEnv = typeof import.meta !== 'undefined' && import.meta.env ? import.meta.env : {};
  for (const key of Object.keys(metaEnv)) {
    if (key.startsWith('VITE_') && FORBIDDEN_CLIENT_SECRET_KEY.test(key)) {
      console.error(`❌ Security violation: server secret "${key}" must NOT be exposed with VITE_ prefix!`);
    }
  }
  let resolvedApiUrl = metaEnv.VITE_API_URL || '/api/v1';

  // When loaded in browser behind Nginx (IP or domain), use same-origin /api/v1 to avoid cross-origin CORS blocks
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host !== 'localhost' && host !== '127.0.0.1') {
      resolvedApiUrl = '/api/v1';
    }
  }

  return {
    MODE: metaEnv.MODE || 'development',
    DEV: Boolean(metaEnv.DEV),
    PROD: Boolean(metaEnv.PROD),
    VITE_API_URL: resolvedApiUrl,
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
