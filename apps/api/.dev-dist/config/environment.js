"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validateEnvironment = validateEnvironment;
const zod_1 = require("zod");
const environmentSchema = zod_1.z.object({
    NODE_ENV: zod_1.z.enum(['development', 'test', 'production']).default('development'),
    PORT: zod_1.z.coerce.number().int().positive().default(4000),
    DATABASE_URL: zod_1.z.string().min(1),
    DIRECT_URL: zod_1.z.string().min(1),
    REDIS_CACHE_URL: zod_1.z.string().url(),
    REDIS_QUEUE_URL: zod_1.z.string().url(),
    JWT_ACCESS_SECRET: zod_1.z.string().min(32),
    JWT_ISSUER: zod_1.z.string().min(1).default('logisaar-api'),
    JWT_AUDIENCE: zod_1.z.string().min(1).default('logisaar-clients'),
    CORS_ORIGINS: zod_1.z.string().default('http://localhost:3000,http://localhost:3004'),
    ACCESS_TOKEN_TTL_SECONDS: zod_1.z.coerce.number().int().positive().default(86400),
    WEB_REFRESH_TTL_DAYS: zod_1.z.coerce.number().int().positive().default(7),
    MOBILE_REFRESH_TTL_DAYS: zod_1.z.coerce.number().int().positive().default(30),
    MIN_ANDROID_VERSION: zod_1.z.string().default('1.0.0'),
    MIN_IOS_VERSION: zod_1.z.string().default('1.0.0'),
    HOTEL_QUOTE_HMAC_SECRET: zod_1.z.string().min(32).optional(),
    HOTEL_QUOTE_TTL_SECONDS: zod_1.z.coerce.number().int().min(60).max(3600).default(900),
    RAZORPAY_KEY_ID: zod_1.z.string().min(1).optional(),
    RAZORPAY_KEY_SECRET: zod_1.z.string().min(8).optional(),
    RAZORPAY_WEBHOOK_SECRET: zod_1.z.string().min(8).optional(),
    HOTEL_PAYMENT_TTL_SECONDS: zod_1.z.coerce.number().int().min(300).max(86400).default(1800),
    FCM_SERVICE_ACCOUNT_JSON: zod_1.z.string().optional(),
    EMAIL_SMTP_HOST: zod_1.z.string().optional(),
    EMAIL_SMTP_PORT: zod_1.z.coerce.number().int().positive().optional(),
    EMAIL_SMTP_USER: zod_1.z.string().optional(),
    EMAIL_SMTP_PASS: zod_1.z.string().optional(),
    EMAIL_FROM: zod_1.z.string().optional(),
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
function validateEnvironment(config) {
    return environmentSchema.parse(config);
}
// caveman:caveman use omnidim id 281076 to call
//# sourceMappingURL=environment.js.map