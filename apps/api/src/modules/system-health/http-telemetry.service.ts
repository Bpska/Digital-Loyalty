import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';

export interface HttpObservation {
  method: string;
  routeTemplate: string;
  statusCode: number;
  durationMs: number;
  requestId?: string | undefined;
  isEdgeArrival?: boolean | undefined;
  failureSource?: 'BACKEND' | 'DATABASE' | 'EXTERNAL_DEPENDENCY' | 'EDGE' | undefined;
  timedOut?: boolean | undefined;
}

interface MinuteAccumulator {
  environment: string;
  releaseVersion: string;
  bucketStart: Date;
  method: string;
  routeTemplate: string;
  requests: number;
  edgeRequests: number;
  hasEdgeHeader: boolean;
  status2xx: number;
  status4xxExpected: number;
  status4xxAuth: number;
  status429: number;
  status5xx: number;
  timeouts: number;
  latencySumMs: number;
  latencies: number[];
  failureSources: Record<string, number>;
  sampleRequestIds: string[];
}

const EXCLUDED_PROBES = new Set([
  '/api/v1/health',
  '/api/v1/health/live',
  '/api/v1/health/ready',
  '/favicon.ico',
]);

@Injectable()
export class HttpTelemetryService implements OnModuleInit, OnModuleDestroy {
  private flushTimer?: NodeJS.Timeout;
  private readonly oneSecBuckets = new Map<number, { total: number; edge: number }>();
  private readonly minuteBuckets = new Map<string, MinuteAccumulator>();
  private readonly registeredRoutes = new Set<string>();
  private readonly startedAt = new Date();

  readonly environment = process.env.APP_ENV || process.env.NODE_ENV || 'development';
  readonly releaseVersion =
    process.env.IMAGE_TAG || process.env.APP_VERSION || process.env.GIT_SHA || '2.0.0-local';

  constructor(private readonly prisma: PrismaService) {}

  async onModuleInit() {
    this.flushTimer = setInterval(() => void this.flush(), 10_000);
    this.flushTimer.unref();
    await this.ensureReleaseRecorded();
  }

  async onModuleDestroy() {
    if (this.flushTimer) clearInterval(this.flushTimer);
    await this.flush().catch(() => {});
  }

  registerRoute(method: string, routeTemplate: string) {
    if (!routeTemplate) return;
    this.registeredRoutes.add(`${method.toUpperCase()} ${routeTemplate}`);
  }

  getRouteInventory(): Array<{ method: string; routeTemplate: string }> {
    return [...this.registeredRoutes]
      .sort()
      .map((entry) => {
        const idx = entry.indexOf(' ');
        return { method: entry.slice(0, idx), routeTemplate: entry.slice(idx + 1) };
      });
  }

  async ensureReleaseRecorded() {
    try {
      const existing = await this.prisma.telemetryRelease.findUnique({
        where: { environment_version: { environment: this.environment, version: this.releaseVersion } },
      });
      if (existing) return;
      const prev = await this.prisma.telemetryRelease.findFirst({
        where: { environment: this.environment, version: { not: this.releaseVersion } },
        orderBy: { deployedAt: 'desc' },
      });
      await this.prisma.telemetryRelease.create({
        data: {
          id: randomUUID(),
          environment: this.environment,
          version: this.releaseVersion,
          previousVersion: prev?.version ?? null,
        },
      });
    } catch {
      // Non-fatal during startup if DB is temporarily unreachable
    }
  }

  isHealthProbe(path: string): boolean {
    const clean = path.split('?')[0] ?? path;
    return EXCLUDED_PROBES.has(clean) || clean.startsWith('/api/v1/health/');
  }

  normalizeRouteTemplate(rawTemplate?: string, rawUrl?: string): string {
    if (rawTemplate && rawTemplate.trim()) return rawTemplate.trim().slice(0, 200);
    const clean = (rawUrl || '/').split('?')[0] || '/';
    return clean
      .replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, ':id')
      .replace(/\/\d{6,}/g, '/:id')
      .slice(0, 200);
  }

  record(obs: HttpObservation) {
    const route = this.normalizeRouteTemplate(obs.routeTemplate);
    if (this.isHealthProbe(route)) return;

    const method = obs.method.toUpperCase();
    this.registerRoute(method, route);

    const nowMs = Date.now();
    const secKey = Math.floor(nowMs / 1000) * 1000;
    const secEntry = this.oneSecBuckets.get(secKey) ?? { total: 0, edge: 0 };
    secEntry.total += 1;
    if (obs.isEdgeArrival) secEntry.edge += 1;
    this.oneSecBuckets.set(secKey, secEntry);

    // Prune 1s buckets older than 120s
    const cutoffSec = secKey - 120_000;
    for (const k of this.oneSecBuckets.keys()) {
      if (k < cutoffSec) this.oneSecBuckets.delete(k);
    }

    const minMs = Math.floor(nowMs / 60_000) * 60_000;
    const bucketKey = `${this.environment}|${this.releaseVersion}|${minMs}|${method}|${route}`;
    let acc = this.minuteBuckets.get(bucketKey);
    if (!acc) {
      acc = {
        environment: this.environment,
        releaseVersion: this.releaseVersion,
        bucketStart: new Date(minMs),
        method,
        routeTemplate: route,
        requests: 0,
        edgeRequests: 0,
        hasEdgeHeader: false,
        status2xx: 0,
        status4xxExpected: 0,
        status4xxAuth: 0,
        status429: 0,
        status5xx: 0,
        timeouts: 0,
        latencySumMs: 0,
        latencies: [],
        failureSources: {},
        sampleRequestIds: [],
      };
      this.minuteBuckets.set(bucketKey, acc);
    }

    acc.requests += 1;
    if (obs.isEdgeArrival) {
      acc.hasEdgeHeader = true;
      acc.edgeRequests += 1;
    }

    const code = obs.statusCode;
    if (code >= 200 && code < 400) acc.status2xx += 1;
    else if (code === 401 || code === 403) acc.status4xxAuth += 1;
    else if (code === 429) acc.status429 += 1;
    else if (code === 408 || code === 504 || obs.timedOut) {
      acc.timeouts += 1;
      acc.status5xx += 1;
    } else if (code >= 400 && code < 500) acc.status4xxExpected += 1;
    else if (code >= 500) acc.status5xx += 1;

    if (code >= 500 || obs.timedOut) {
      const src = obs.failureSource ?? (obs.timedOut ? 'EDGE' : 'BACKEND');
      acc.failureSources[src] = (acc.failureSources[src] ?? 0) + 1;
      if (obs.requestId && acc.sampleRequestIds.length < 10) {
        acc.sampleRequestIds.push(obs.requestId);
      }
    }

    const dur = Math.max(0, Math.round(obs.durationMs));
    acc.latencySumMs += dur;
    if (acc.latencies.length < 256) {
      acc.latencies.push(dur);
    } else {
      const idx = Math.floor(Math.random() * acc.requests);
      if (idx < 256) acc.latencies[idx] = dur;
    }
  }

  private percentile(sorted: number[], p: number): number {
    if (!sorted.length) return 0;
    const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1));
    return sorted[idx] ?? 0;
  }

  /**
   * Returns an instant in-memory latency snapshot (p50, p95, p99) across active buckets.
   */
  getLiveLatencySnapshot(): { sampleSize: number; p50Ms: number; p95Ms: number; p99Ms: number } {
    const samples: number[] = [];
    for (const acc of this.minuteBuckets.values()) {
      samples.push(...acc.latencies);
    }
    samples.sort((a, b) => a - b);
    return {
      sampleSize: samples.length,
      p50Ms: this.percentile(samples, 50),
      p95Ms: this.percentile(samples, 95),
      p99Ms: this.percentile(samples, 99),
    };
  }

  async flush() {
    if (!this.minuteBuckets.size) return;
    const entries = [...this.minuteBuckets.entries()];
    this.minuteBuckets.clear();

    for (const [, acc] of entries) {
      const sorted = [...acc.latencies].sort((a, b) => a - b);
      const p50 = this.percentile(sorted, 50);
      const p95 = this.percentile(sorted, 95);
      const p99 = this.percentile(sorted, 99);

      try {
        const existing = await this.prisma.apiRouteMetricBucket.findUnique({
          where: {
            environment_releaseVersion_bucketStart_method_routeTemplate: {
              environment: acc.environment,
              releaseVersion: acc.releaseVersion,
              bucketStart: acc.bucketStart,
              method: acc.method,
              routeTemplate: acc.routeTemplate,
            },
          },
        });

        if (!existing) {
          await this.prisma.apiRouteMetricBucket.create({
            data: {
              id: randomUUID(),
              environment: acc.environment,
              releaseVersion: acc.releaseVersion,
              bucketStart: acc.bucketStart,
              windowSeconds: 60,
              method: acc.method,
              routeTemplate: acc.routeTemplate,
              requests: acc.requests,
              edgeRequests: acc.hasEdgeHeader ? acc.edgeRequests : null,
              status2xx: acc.status2xx,
              status4xxExpected: acc.status4xxExpected,
              status4xxAuth: acc.status4xxAuth,
              status429: acc.status429,
              status5xx: acc.status5xx,
              timeouts: acc.timeouts,
              latencySumMs: acc.latencySumMs,
              latencyP50Ms: p50,
              latencyP95Ms: p95,
              latencyP99Ms: p99,
              failureSources: acc.failureSources as Prisma.InputJsonValue,
              sampleRequestIds: acc.sampleRequestIds as Prisma.InputJsonValue,
            },
          });
        } else {
          const prevSources = (existing.failureSources as Record<string, number> | null) ?? {};
          const mergedSources: Record<string, number> = { ...prevSources };
          for (const [k, v] of Object.entries(acc.failureSources)) {
            mergedSources[k] = (mergedSources[k] ?? 0) + v;
          }
          const prevIds = Array.isArray(existing.sampleRequestIds) ? (existing.sampleRequestIds as string[]) : [];
          const mergedIds = [...new Set([...prevIds, ...acc.sampleRequestIds])].slice(0, 10);

          await this.prisma.apiRouteMetricBucket.update({
            where: { id: existing.id },
            data: {
              requests: { increment: acc.requests },
              ...(acc.hasEdgeHeader ? { edgeRequests: (existing.edgeRequests ?? 0) + acc.edgeRequests } : {}),
              status2xx: { increment: acc.status2xx },
              status4xxExpected: { increment: acc.status4xxExpected },
              status4xxAuth: { increment: acc.status4xxAuth },
              status429: { increment: acc.status429 },
              status5xx: { increment: acc.status5xx },
              timeouts: { increment: acc.timeouts },
              latencySumMs: { increment: acc.latencySumMs },
              latencyP50Ms: Math.round((existing.latencyP50Ms + p50) / 2),
              latencyP95Ms: Math.max(existing.latencyP95Ms, p95),
              latencyP99Ms: Math.max(existing.latencyP99Ms, p99),
              failureSources: mergedSources as Prisma.InputJsonValue,
              sampleRequestIds: mergedIds as Prisma.InputJsonValue,
            },
          });
        }
      } catch {
        // Do not crash request handling if telemetry flush fails
      }
    }
  }

  getTrafficSummary(windowSeconds: number, dbTotals: { totalRequests: number; totalEdgeRequests: number | null }) {
    const nowMs = Date.now();
    const lastCompleteSec = Math.floor(nowMs / 1000) * 1000 - 1000;
    const secBucket = this.oneSecBuckets.get(lastCompleteSec);

    const lastCompleteMinEnd = Math.floor(nowMs / 60_000) * 60_000;
    const lastCompleteMinStart = lastCompleteMinEnd - 60_000;
    let lastMinTotal = 0;
    let lastMinEdge = 0;
    for (const [k, v] of this.oneSecBuckets.entries()) {
      if (k >= lastCompleteMinStart && k < lastCompleteMinEnd) {
        lastMinTotal += v.total;
        lastMinEdge += v.edge;
      }
    }

    const effectiveWindow = Math.max(1, windowSeconds);
    return {
      lastCompleteSecond: {
        bucketAt: new Date(lastCompleteSec).toISOString(),
        backendRequests: secBucket?.total ?? 0,
        edgeRequests: secBucket?.edge ? secBucket.edge : null,
        source: 'IN_PROCESS_FASTIFY_1S_RING',
        resolutionSeconds: 1,
        excludesHealthProbes: true,
      },
      lastCompleteMinute: {
        bucketStart: new Date(lastCompleteMinStart).toISOString(),
        bucketEnd: new Date(lastCompleteMinEnd).toISOString(),
        backendRequests: lastMinTotal,
        edgeRequests: lastMinEdge > 0 ? lastMinEdge : null,
        source: 'IN_PROCESS_FASTIFY_60S_ROLLUP',
        resolutionSeconds: 60,
        excludesHealthProbes: true,
      },
      averageRps: {
        windowSeconds: effectiveWindow,
        backendRps: Number((dbTotals.totalRequests / effectiveWindow).toFixed(3)),
        edgeRps:
          dbTotals.totalEdgeRequests !== null
            ? Number((dbTotals.totalEdgeRequests / effectiveWindow).toFixed(3))
            : null,
        totalRequests: dbTotals.totalRequests,
        source: 'POSTGRES_60S_ROUTE_BUCKETS',
        resolutionSeconds: 60,
        excludesHealthProbes: true,
      },
      processStartedAt: this.startedAt.toISOString(),
    };
  }

  async recordClientError(input: {
    environment?: string | undefined;
    appSurface: string;
    releaseVersion: string;
    routeTemplate: string;
    statusCode?: number | undefined;
    errorCode?: string | undefined;
    requestId?: string | undefined;
  }) {
    await this.prisma.clientErrorTelemetry.create({
      data: {
        id: randomUUID(),
        environment: input.environment || this.environment,
        appSurface: input.appSurface.slice(0, 40),
        releaseVersion: input.releaseVersion.slice(0, 80),
        routeTemplate: this.normalizeRouteTemplate(input.routeTemplate),
        statusCode: input.statusCode ?? null,
        errorCode: input.errorCode ? input.errorCode.slice(0, 80) : null,
        requestId: input.requestId ? input.requestId.slice(0, 120) : null,
      },
    });
    return { recorded: true };
  }
}
