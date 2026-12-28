import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export const CSRF_COOKIE_NAME = 'heylane_csrf';
export const CSRF_HEADER_NAME = 'x-csrf-token';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);
const EXEMPT_PREFIXES = [
  '/api/v1/health',
  '/api/v1/auth/login',
  '/api/v1/auth/register',
  '/api/v1/auth/otp/',
  '/api/v1/auth/forgot-password',
  '/api/v1/auth/reset-password',
  '/api/v1/auth/refresh',
  '/api/v1/auth/google',
  '/webhooks/',
];

function isExemptPath(rawUrl: string): boolean {
  const path = rawUrl.split('?')[0] ?? '';
  if (EXEMPT_PREFIXES.some((prefix) => path.startsWith(prefix))) return true;
  if (/^\/api\/v1\/.*\/webhooks?(\/|$)/.test(path)) return true;
  return false;
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  const cookies: Record<string, string> = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) cookies[key] = decodeURIComponent(val);
  }
  return cookies;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

/**
 * Registers double-submit cookie CSRF protection + Fetch Metadata cross-site blocking.
 * Compatible with native mobile Bearer-token clients and web SPAs.
 */
export function registerCsrfProtection(fastify: FastifyInstance): void {
  const isProd = process.env.NODE_ENV === 'production';

  fastify.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
    const method = req.method.toUpperCase();
    if (SAFE_METHODS.has(method) || isExemptPath(req.url)) {
      return;
    }

    const cookieHeader = req.headers.cookie;
    const hasCookie = Boolean(cookieHeader && cookieHeader.trim().length > 0);
    if (!hasCookie) {
      // Non-browser clients (mobile app, curl, server-to-server) using Bearer headers only.
      return;
    }

    const cookies = parseCookies(cookieHeader);
    const csrfCookie = cookies[CSRF_COOKIE_NAME];
    const headerRaw = req.headers[CSRF_HEADER_NAME];
    const csrfHeader = Array.isArray(headerRaw) ? headerRaw[0] : headerRaw;
    const secFetchSite = String(req.headers['sec-fetch-site'] ?? '').toLowerCase();

    if (secFetchSite === 'cross-site') {
      return reply.code(403).send({
        error: {
          code: 'CSRF_BLOCKED',
          message: 'Cross-site state-changing request rejected',
        },
      });
    }

    if (csrfCookie && csrfHeader) {
      if (!safeEqual(csrfCookie, csrfHeader)) {
        return reply.code(403).send({
          error: {
            code: 'CSRF_TOKEN_INVALID',
            message: 'Invalid CSRF token',
          },
        });
      }
      return;
    }

    // Reject cookie-only mutating requests that lack both Authorization: Bearer and X-CSRF-Token.
    const authHeader = String(req.headers.authorization ?? '');
    const hasBearer = authHeader.startsWith('Bearer ') && authHeader.length > 10;
    if (csrfCookie && !hasBearer && !csrfHeader) {
      return reply.code(403).send({
        error: {
          code: 'CSRF_TOKEN_MISSING',
          message: 'Missing CSRF token header',
        },
      });
    }
  });

  fastify.addHook('onSend', async (req: FastifyRequest, reply: FastifyReply, payload) => {
    const method = req.method.toUpperCase();
    if (method === 'GET' || method === 'HEAD') {
      const cookies = parseCookies(req.headers.cookie);
      if (!cookies[CSRF_COOKIE_NAME] && !reply.hasHeader('set-cookie')) {
        const token = randomBytes(16).toString('hex');
        const attrs = [
          `${CSRF_COOKIE_NAME}=${token}`,
          'Path=/',
          'SameSite=Lax',
          ...(isProd ? ['Secure'] : []),
        ].join('; ');
        void reply.header('Set-Cookie', attrs);
      }
    }
    return payload;
  });
}
