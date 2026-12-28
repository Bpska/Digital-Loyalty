import { z } from 'zod';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  TRUSTED_PROXY_CIDRS: z.string().default(''),
  DATABASE_URL: z.string().min(1),
  DATABASE_READ_URL: z.string().min(1).optional(),
  DIRECT_URL: z.string().min(1),
  REDIS_CACHE_URL: z.string().url(),
  REDIS_QUEUE_URL: z.string().url(),
  FORCE_HTTPS: z.enum(['true', 'false']).optional(),
  MAX_INFLIGHT_REQUESTS: z.coerce.number().int().positive().optional(),
  MAX_EVENT_LOOP_LAG_MS: z.coerce.number().int().positive().optional(),
  SHUTDOWN_TIMEOUT_MS: z.coerce.number().int().positive().optional(),
  SHUTDOWN_DRAIN_DELAY_MS: z.coerce.number().int().nonnegative().optional(),
  OBJECT_STORAGE_ENDPOINT: z.string().url().optional(),
  OBJECT_STORAGE_REGION: z.string().min(1).optional(),
  OBJECT_STORAGE_BUCKET: z.string().min(1).optional(),
  OBJECT_STORAGE_ACCESS_KEY_ID: z.string().min(1).optional(),
  OBJECT_STORAGE_SECRET_ACCESS_KEY: z.string().min(1).optional(),
  OBJECT_STORAGE_PUBLIC_URL: z.string().url().optional(),
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_ISSUER: z.string().min(1).default('logisaar-api'),
  JWT_AUDIENCE: z.string().min(1).default('logisaar-clients'),
  CORS_ORIGINS: z.string().default('http://localhost:3000,http://localhost:3004'),
  ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(86400),
  WEB_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  MOBILE_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(30),
  MIN_ANDROID_VERSION: z.string().default('1.0.0'),
  MIN_IOS_VERSION: z.string().default('1.0.0'),
  HOTEL_QUOTE_HMAC_SECRET: z.string().min(32).optional(),
  HOTEL_QUOTE_TTL_SECONDS: z.coerce.number().int().min(60).max(3600).default(900),
  RAZORPAY_KEY_ID: z.string().min(1).optional(),
  RAZORPAY_KEY_SECRET: z.string().min(8).optional(),
  RAZORPAY_WEBHOOK_SECRET: z.string().min(8).optional(),
  HOTEL_PAYMENT_TTL_SECONDS: z.coerce.number().int().min(300).max(86400).default(1800),
  FCM_SERVICE_ACCOUNT_JSON: z.string().optional(),
  EMAIL_SMTP_HOST: z.string().optional(),
  EMAIL_SMTP_PORT: z.coerce.number().int().positive().optional(),
  EMAIL_SMTP_USER: z.string().optional(),
  EMAIL_SMTP_PASS: z.string().optional(),
  EMAIL_FROM: z.string().optional(),
  EMAIL_OTP_ENABLED: z.enum(['true', 'false']).default('false'),
  EMAIL_OTP_SECRET: z.string().min(32).optional(),
  EMAIL_OTP_DAILY_LIMIT: z.coerce.number().int().positive().default(100),
  EMAIL_SMTP_ALLOW_INSECURE: z.enum(['true', 'false']).default('false'),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().int().positive().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  SMTP_FROM: z.string().optional(),
}).refine((data) => {
  if (data.NODE_ENV === 'production') {
    const secret = data.JWT_ACCESS_SECRET.toLowerCase();
    if (secret.includes('replace') || secret.includes('change-me') || secret.includes('placeholder')) {
      return false;
    }
  }
  return true;
}, {
  message: 'JWT_ACCESS_SECRET cannot use insecure placeholder values in production',
  path: ['JWT_ACCESS_SECRET'],
}).superRefine((data, ctx) => {
  if (data.EMAIL_OTP_ENABLED !== 'true') return;
  const required = ['EMAIL_SMTP_HOST', 'EMAIL_SMTP_PORT', 'EMAIL_FROM', 'EMAIL_OTP_SECRET'] as const;
  for (const key of required) {
    if (!data[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'Required when email OTP is enabled' });
  }
  if (data.NODE_ENV === 'production' || data.EMAIL_SMTP_ALLOW_INSECURE !== 'true') {
    for (const key of ['EMAIL_SMTP_USER', 'EMAIL_SMTP_PASS'] as const) {
      if (!data[key]) ctx.addIssue({ code: 'custom', path: [key], message: 'Required for authenticated SMTP' });
    }
  }
  if (data.NODE_ENV === 'production' && data.EMAIL_SMTP_ALLOW_INSECURE === 'true') {
    ctx.addIssue({ code: 'custom', path: ['EMAIL_SMTP_ALLOW_INSECURE'], message: 'Plain SMTP is restricted to local development' });
  }
  if (data.NODE_ENV === 'production' && (data.EMAIL_OTP_SECRET === data.JWT_ACCESS_SECRET || /replace|change-me|placeholder/i.test(data.EMAIL_OTP_SECRET ?? ''))) {
    ctx.addIssue({ code: 'custom', path: ['EMAIL_OTP_SECRET'], message: 'Use a separate randomly generated secret' });
  }
});

export type Environment = z.infer<typeof environmentSchema>;

export function validateEnvironment(config: Record<string, unknown>): Environment {
  return environmentSchema.parse(config);
}
// caveman:caveman use omnidim id 281076 to call
