import { promisify } from 'node:util';
import { brotliCompress as brotliCb, constants as zlibConstants, gzip as gzipCb } from 'node:zlib';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

const brotliAsync = promisify(brotliCb);
const gzipAsync = promisify(gzipCb);

const MIN_COMPRESS_BYTES = 1024;
const COMPRESSIBLE_CONTENT_TYPE = /^(application\/(json|javascript|xml|problem\+json)|text\/|image\/svg\+xml)/i;

/**
 * Built-in non-blocking Brotli (br) + Gzip HTTP response compression hook for Fastify.
 * Prefers Brotli (quality 4 for low latency) when supported by the client.
 */
export function registerHttpCompression(fastify: FastifyInstance): void {
  fastify.addHook('onSend', async (req: FastifyRequest, reply: FastifyReply, payload) => {
    if (req.method === 'HEAD' || reply.statusCode === 204 || reply.statusCode === 304) {
      return payload;
    }
    if (reply.hasHeader('content-encoding')) {
      return payload;
    }
    if (typeof payload !== 'string' && !Buffer.isBuffer(payload)) {
      return payload;
    }

    const contentType = String(reply.getHeader('content-type') ?? '');
    if (contentType && !COMPRESSIBLE_CONTENT_TYPE.test(contentType)) {
      return payload;
    }

    const rawBuffer = Buffer.isBuffer(payload) ? payload : Buffer.from(payload, 'utf8');
    if (rawBuffer.byteLength < MIN_COMPRESS_BYTES) {
      return payload;
    }

    void reply.header('Vary', 'Accept-Encoding');
    const acceptEncoding = String(req.headers['accept-encoding'] ?? '').toLowerCase();

    if (/\bbr\b/.test(acceptEncoding)) {
      const compressed = await brotliAsync(rawBuffer, {
        params: {
          [zlibConstants.BROTLI_PARAM_QUALITY]: 4,
          [zlibConstants.BROTLI_PARAM_SIZE_HINT]: rawBuffer.byteLength,
        },
      });
      if (compressed.byteLength < rawBuffer.byteLength) {
        void reply.header('Content-Encoding', 'br');
        void reply.header('Content-Length', compressed.byteLength);
        return compressed;
      }
    } else if (/\bgzip\b/.test(acceptEncoding)) {
      const compressed = await gzipAsync(rawBuffer, { level: 6 });
      if (compressed.byteLength < rawBuffer.byteLength) {
        void reply.header('Content-Encoding', 'gzip');
        void reply.header('Content-Length', compressed.byteLength);
        return compressed;
      }
    }

    return payload;
  });
}
