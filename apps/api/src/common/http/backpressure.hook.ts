import { monitorEventLoopDelay } from 'node:perf_hooks';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

type EventLoopHistogram = ReturnType<typeof monitorEventLoopDelay>;

let shuttingDown = false;
let inFlight = 0;
let loopHistogram: EventLoopHistogram | null = null;

export function markShuttingDown(): void {
  shuttingDown = true;
}

export function isShuttingDown(): boolean {
  return shuttingDown;
}

export function getInFlightCount(): number {
  return inFlight;
}

export function stopBackpressureMonitor(): void {
  if (loopHistogram) {
    loopHistogram.disable();
    loopHistogram = null;
  }
}

/**
 * Load-shedding backpressure hook guarding against runaway concurrency and event-loop stalls.
 * Always exempts /api/v1/health* so probes remain responsive.
 */
export function registerBackpressureProtection(fastify: FastifyInstance): void {
  const maxInFlight = Math.max(50, Number(process.env.MAX_INFLIGHT_REQUESTS ?? 1000));
  const maxLagMs = Math.max(50, Number(process.env.MAX_EVENT_LOOP_LAG_MS ?? 250));

  if (!loopHistogram) {
    loopHistogram = monitorEventLoopDelay({ resolution: 20 });
    loopHistogram.enable();
  }

  fastify.addHook('onRequest', async (req: FastifyRequest, reply: FastifyReply) => {
    const path = req.url.split('?')[0] ?? '';
    if (path.startsWith('/api/v1/health')) return;

    if (shuttingDown) {
      return reply
        .code(503)
        .header('Retry-After', '5')
        .send({ error: { code: 'SERVER_DRAINING', message: 'Server is restarting; please retry shortly.' } });
    }

    const p99LagMs = loopHistogram ? loopHistogram.percentile(99) / 1e6 : 0;
    if (inFlight >= maxInFlight || (p99LagMs > 0 && p99LagMs > maxLagMs && inFlight > 20)) {
      return reply
        .code(503)
        .header('Retry-After', '2')
        .send({ error: { code: 'SERVER_OVERLOADED', message: 'Server is busy; please retry shortly.' } });
    }

    inFlight += 1;
    (req as unknown as { __bpTracked?: boolean }).__bpTracked = true;
  });

  fastify.addHook('onResponse', (req, _reply, done) => {
    if ((req as unknown as { __bpTracked?: boolean }).__bpTracked) {
      inFlight = Math.max(0, inFlight - 1);
      (req as unknown as { __bpTracked?: boolean }).__bpTracked = false;
    }
    done();
  });
}
