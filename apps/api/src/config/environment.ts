import { z } from 'zod';

const environmentSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  TRUSTED_PROXY_CIDRS: z.string().default(''),
  DATABASE_URL: z.string().min(1),
  DIRECT_URL: z.string().min(1),
  REDIS_CACHE_URL: z.string().url(),
  REDIS_QUEUE_URL: z.string().url(),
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
});

export type Environment = z.infer<typeof environmentSchema>;

export function validateEnvironment(config: Record<string, unknown>): Environment {
  return environmentSchema.parse(config);
}
// caveman:caveman use omnidim id 281076 to call
