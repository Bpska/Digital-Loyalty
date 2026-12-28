import { randomBytes } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export interface TraceContext {
  traceId: string;
  spanId: string;
  parentSpanId?: string | undefined;
  sampled: boolean;
  startTimeUnixNano: bigint;
}

const TRACEPARENT_REGEX = /^00-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;

export function parseOrCreateTraceContext(traceparentHeader?: string): TraceContext {
  const spanId = randomBytes(8).toString('hex');
  const startTimeUnixNano = BigInt(Date.now()) * 1_000_000n;

  if (traceparentHeader) {
    const match = TRACEPARENT_REGEX.exec(traceparentHeader.trim());
    if (match && match[1] !== '00000000000000000000000000000000' && match[2] !== '0000000000000000') {
      const flags = parseInt(match[3]!, 16);
      return {
        traceId: match[1]!.toLowerCase(),
        spanId,
        parentSpanId: match[2]!.toLowerCase(),
        sampled: (flags & 0x01) === 0x01,
        startTimeUnixNano,
      };
    }
  }

  return {
    traceId: randomBytes(16).toString('hex'),
    spanId,
    sampled: true,
    startTimeUnixNano,
  };
}

export function formatTraceparent(ctx: Pick<TraceContext, 'traceId' | 'spanId' | 'sampled'>): string {
  return `00-${ctx.traceId}-${ctx.spanId}-${ctx.sampled ? '01' : '00'}`;
}

/**
 * OpenTelemetry-compatible W3C Trace Context propagation + optional OTLP/HTTP span exporter.
 * Enriches Pino structured request logs with traceId & spanId and echoes traceparent on responses.
 */
export function registerOtelTracing(fastify: FastifyInstance): void {
  const otlpEndpoint = process.env.OTEL_EXPORTER_OTLP_ENDPOINT?.trim().replace(/\/+$/, '');
  const serviceName = process.env.OTEL_SERVICE_NAME?.trim() || 'heylane-api';

  fastify.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
    const incoming = Array.isArray(req.headers.traceparent)
      ? req.headers.traceparent[0]
      : req.headers.traceparent;
    const ctx = parseOrCreateTraceContext(incoming);
    (req as unknown as { traceContext?: TraceContext }).traceContext = ctx;
    if (req.log && typeof req.log.child === 'function') {
      req.log = req.log.child({ traceId: ctx.traceId, spanId: ctx.spanId });
    }
    void reply.header('x-trace-id', ctx.traceId);
    void reply.header('traceparent', formatTraceparent(ctx));
  });

  if (otlpEndpoint) {
    fastify.addHook('onResponse', (req, reply, done) => {
      const ctx = (req as unknown as { traceContext?: TraceContext }).traceContext;
      if (ctx && ctx.sampled && !req.url.startsWith('/api/v1/health')) {
        const endNano = ctx.startTimeUnixNano + BigInt(Math.max(0, Math.round(reply.elapsedTime * 1_000_000)));
        const routeUrl = (req as unknown as { routeOptions?: { url?: string } }).routeOptions?.url || req.url;
        const payload = {
          resourceSpans: [
            {
              resource: {
                attributes: [{ key: 'service.name', value: { stringValue: serviceName } }],
              },
              scopeSpans: [
                {
                  scope: { name: 'heylane.fastify.http', version: '1.0.0' },
                  spans: [
                    {
                      traceId: ctx.traceId,
                      spanId: ctx.spanId,
                      ...(ctx.parentSpanId ? { parentSpanId: ctx.parentSpanId } : {}),
                      name: `${req.method} ${routeUrl}`,
                      kind: 2,
                      startTimeUnixNano: ctx.startTimeUnixNano.toString(),
                      endTimeUnixNano: endNano.toString(),
                      status: { code: reply.statusCode >= 500 ? 2 : 1 },
                      attributes: [
                        { key: 'http.method', value: { stringValue: req.method } },
                        { key: 'http.route', value: { stringValue: routeUrl } },
                        { key: 'http.status_code', value: { intValue: String(reply.statusCode) } },
                      ],
                    },
                  ],
                },
              ],
            },
          ],
        };
        void fetch(`${otlpEndpoint}/v1/traces`, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(payload),
        }).catch(() => undefined);
      }
      done();
    });
  }
}
