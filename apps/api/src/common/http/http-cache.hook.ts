import { createHash } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

const PUBLIC_CACHE_PREFIXES = ['/api/v1/public/', '/api/v1/app/'];

/**
 * Adds Cache-Control + weak ETag + 304 Not Modified handling for public GET endpoints.
 */
export function registerHttpCacheHeaders(fastify: FastifyInstance): void {
  fastify.addHook('onSend', async (req: FastifyRequest, reply: FastifyReply, payload) => {
    if (req.method !== 'GET' || reply.statusCode !== 200) {
      return payload;
    }
    const path = req.url.split('?')[0] ?? '';
    if (!PUBLIC_CACHE_PREFIXES.some((prefix) => path.startsWith(prefix))) {
      return payload;
    }
    if (!reply.hasHeader('cache-control')) {
      void reply.header('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
    }
    if (typeof payload === 'string' || Buffer.isBuffer(payload)) {
      const digest = createHash('sha256').update(payload).digest('hex').slice(0, 16);
      const etag = `W/"${digest}"`;
      void reply.header('ETag', etag);
      const ifNoneMatch = req.headers['if-none-match'];
      if (ifNoneMatch && ifNoneMatch === etag) {
        reply.code(304);
        void reply.removeHeader('content-length');
        return '';
      }
    }
    return payload;
  });
}
