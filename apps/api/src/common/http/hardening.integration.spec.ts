import Fastify, { type FastifyInstance } from 'fastify';
import { brotliDecompressSync, gunzipSync } from 'node:zlib';
import { registerHttpCompression } from './compression.hook';
import { CSRF_COOKIE_NAME, CSRF_HEADER_NAME, registerCsrfProtection } from './csrf.hook';
import { registerHttpCacheHeaders } from './http-cache.hook';
import { registerOtelTracing } from '../telemetry/otel-tracing.hook';
import { normalizePagination, paginateCursor, paginateOffset } from '../pagination/pagination.dto';

describe('HTTP Hardening Integration (Compression, OTel Tracing, ETag, CSRF, Pagination)', () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = Fastify();
    registerOtelTracing(app);
    registerCsrfProtection(app);
    registerHttpCacheHeaders(app);
    registerHttpCompression(app);

    app.get('/api/v1/public/catalog', async () => ({
      items: Array.from({ length: 80 }, (_, i) => ({
        id: `item-${i}`,
        name: `Sample HeyLane Product ${i}`,
        description: 'Repeated compressible description text for Brotli and Gzip verification.',
      })),
    }));

    app.post('/api/v1/orders', async () => ({ ok: true }));
    await app.ready();
  });

  afterAll(async () => {
    await app.close();
  });

  it('compresses large JSON responses with Brotli (br) and Gzip when requested', async () => {
    const brRes = await app.inject({
      method: 'GET',
      url: '/api/v1/public/catalog',
      headers: { 'accept-encoding': 'br, gzip' },
    });
    expect(brRes.statusCode).toBe(200);
    expect(brRes.headers['content-encoding']).toBe('br');
    const decodedBr = JSON.parse(brotliDecompressSync(brRes.rawPayload).toString('utf8')) as { items: unknown[] };
    expect(decodedBr.items).toHaveLength(80);

    const gzRes = await app.inject({
      method: 'GET',
      url: '/api/v1/public/catalog',
      headers: { 'accept-encoding': 'gzip' },
    });
    expect(gzRes.statusCode).toBe(200);
    expect(gzRes.headers['content-encoding']).toBe('gzip');
    const decodedGz = JSON.parse(gunzipSync(gzRes.rawPayload).toString('utf8')) as { items: unknown[] };
    expect(decodedGz.items).toHaveLength(80);
  });

  it('propagates W3C traceparent and emits ETag + 304 Not Modified', async () => {
    const incomingTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
    const res1 = await app.inject({
      method: 'GET',
      url: '/api/v1/public/catalog',
      headers: { traceparent: `00-${incomingTraceId}-00f067aa0ba902b7-01` },
    });
    expect(res1.statusCode).toBe(200);
    expect(res1.headers['x-trace-id']).toBe(incomingTraceId);
    expect(String(res1.headers.traceparent)).toMatch(new RegExp(`^00-${incomingTraceId}-[0-9a-f]{16}-01$`));
    expect(res1.headers['cache-control']).toContain('max-age=60');
    const etag = String(res1.headers.etag);
    expect(etag).toMatch(/^W\/"[0-9a-f]{16}"$/);

    const res304 = await app.inject({
      method: 'GET',
      url: '/api/v1/public/catalog',
      headers: { 'if-none-match': etag },
    });
    expect(res304.statusCode).toBe(304);
  });

  it('enforces double-submit CSRF protection on cookie-authenticated mutations while allowing valid tokens', async () => {
    const blocked = await app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      headers: { cookie: `${CSRF_COOKIE_NAME}=token123` },
      payload: {},
    });
    expect(blocked.statusCode).toBe(403);

    const mismatched = await app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      headers: {
        cookie: `${CSRF_COOKIE_NAME}=token123`,
        [CSRF_HEADER_NAME]: 'wrong-token',
      },
      payload: {},
    });
    expect(mismatched.statusCode).toBe(403);

    const allowed = await app.inject({
      method: 'POST',
      url: '/api/v1/orders',
      headers: {
        cookie: `${CSRF_COOKIE_NAME}=token123`,
        [CSRF_HEADER_NAME]: 'token123',
      },
      payload: {},
    });
    expect(allowed.statusCode).toBe(200);
  });

  it('computes offset and cursor pagination metadata accurately', () => {
    const norm = normalizePagination({ page: 2, limit: 250 });
    expect(norm).toEqual({ page: 2, limit: 100, skip: 100, take: 100 });

    const offset = paginateOffset(['a', 'b'], 5, 2, 2);
    expect(offset.meta).toEqual({
      page: 2,
      limit: 2,
      total: 5,
      totalPages: 3,
      hasNextPage: true,
      hasPreviousPage: true,
    });

    const cursor = paginateCursor([{ id: '1' }, { id: '2' }, { id: '3' }], 2, (x) => x.id);
    expect(cursor.items).toHaveLength(2);
    expect(cursor.meta).toEqual({ limit: 2, nextCursor: '2', hasNextPage: true });
  });
});
