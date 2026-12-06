import { Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';
import type { AuthPrincipal } from '../../common/http/request-context';
import { HttpTelemetryService } from './http-telemetry.service';
import { SystemHealthCollectorService } from './system-health-collector.service';
import { BackupRestoreService } from './backup-restore.service';

const RANGE_SECONDS: Record<string, number> = {
  '15m': 15 * 60,
  '1h': 3600,
  '6h': 6 * 3600,
  '24h': 24 * 3600,
  '7d': 7 * 86400,
};

const STALE_MS = 3 * 60_000;

@Injectable()
export class SystemHealthQueryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly httpTelemetry: HttpTelemetryService,
    private readonly collector: SystemHealthCollectorService,
    private readonly backupRestore: BackupRestoreService,
  ) {}

  resolveEnv(environment?: string): string {
    if (environment && ['production', 'staging', 'development', 'test'].includes(environment)) {
      return environment;
    }
    return this.httpTelemetry.environment;
  }

  resolveWindow(range?: string): { range: string; windowSeconds: number; since: Date } {
    const key = range && RANGE_SECONDS[range] ? range : '1h';
    const windowSeconds = RANGE_SECONDS[key]!;
    return {
      range: key,
      windowSeconds,
      since: new Date(Date.now() - windowSeconds * 1000),
    };
  }

  private computeStale(at?: Date | null): boolean {
    if (!at) return true;
    return Date.now() - at.getTime() > STALE_MS;
  }

  async getOverview(environment?: string, range?: string) {
    const env = this.resolveEnv(environment);
    const { range: rangeKey, windowSeconds, since } = this.resolveWindow(range);

    const [latestInfra, latestDb, openIncidents, latestBackup, latestRestore, latestProbes, buckets] =
      await Promise.all([
        this.prisma.infraSnapshot.findFirst({ where: { environment: env }, orderBy: { collectedAt: 'desc' } }),
        this.prisma.databaseHealthSnapshot.findFirst({ where: { environment: env }, orderBy: { collectedAt: 'desc' } }),
        this.prisma.systemIncident.findMany({
          where: { environment: env, status: { in: ['OPEN', 'ACKNOWLEDGED'] } },
          orderBy: { lastSeenAt: 'desc' },
          take: 25,
        }),
        this.prisma.backupRestoreRun.findFirst({
          where: { environment: env, kind: 'BACKUP' },
          orderBy: { startedAt: 'desc' },
        }),
        this.prisma.backupRestoreRun.findFirst({
          where: { environment: env, kind: 'RESTORE_DRILL' },
          orderBy: { startedAt: 'desc' },
        }),
        this.prisma.syntheticProbeRun.findMany({
          where: { environment: env },
          orderBy: { checkedAt: 'desc' },
          take: 10,
        }),
        this.prisma.apiRouteMetricBucket.findMany({
          where: { environment: env, bucketStart: { gte: since } },
          select: { requests: true, edgeRequests: true, status5xx: true, timeouts: true },
        }),
      ]);

    const totalRequests = buckets.reduce((s, b) => s + b.requests, 0);
    const hasEdge = buckets.some((b) => b.edgeRequests !== null);
    const totalEdgeRequests = hasEdge ? buckets.reduce((s, b) => s + (b.edgeRequests ?? 0), 0) : null;
    const total5xx = buckets.reduce((s, b) => s + b.status5xx, 0);
    const errorRate = totalRequests > 0 ? Number(((total5xx / totalRequests) * 100).toFixed(2)) : 0;

    const infraStale = this.computeStale(latestInfra?.collectedAt);
    const dbStale = this.computeStale(latestDb?.collectedAt);

    const componentStatus = (raw: string | undefined, stale: boolean): 'Healthy' | 'Degraded' | 'Down' | 'Unknown' => {
      if (!raw) return 'Unknown';
      if (raw === 'DOWN') return 'Down';
      if (stale || raw === 'DEGRADED') return 'Degraded';
      if (raw === 'HEALTHY') return 'Healthy';
      return 'Unknown';
    };

    const components = [
      {
        name: 'Backend API',
        status: total5xx > 10 && errorRate > 5 ? 'Degraded' : latestProbes.some((p) => p.status === 'DOWN') ? 'Down' : 'Healthy',
        source: 'FASTIFY_TELEMETRY + SYNTHETIC_PROBES',
        lastCollectedAt: new Date().toISOString(),
        resolution: '1s / 60s',
      },
      {
        name: 'PostgreSQL Database',
        status: componentStatus(latestDb?.status, dbStale),
        source: 'PG_STAT_ACTIVITY + READINESS_PROBE',
        lastCollectedAt: latestDb?.collectedAt.toISOString() ?? null,
        resolution: '30s',
        stale: dbStale,
      },
      {
        name: 'Infrastructure & Cache',
        status: componentStatus(latestInfra?.status, infraStale),
        source: 'HOST_OS + REDIS_INFO + OUTBOX',
        lastCollectedAt: latestInfra?.collectedAt.toISOString() ?? null,
        resolution: '30s',
        stale: infraStale,
      },
      {
        name: 'Backups & Recovery',
        status: !latestBackup
          ? 'Unknown'
          : latestBackup.status === 'FAILED' || latestRestore?.status === 'FAILED'
            ? 'Degraded'
            : 'Healthy',
        source: 'PG_BACKUP_AND_ISOLATED_RESTORE',
        lastCollectedAt: (latestRestore?.finishedAt ?? latestBackup?.finishedAt)?.toISOString() ?? null,
        resolution: 'On-demand / Scheduled',
      },
    ];

    const hasDown = components.some((c) => c.status === 'Down');
    const hasDegraded = components.some((c) => c.status === 'Degraded');
    const overallStatus = hasDown ? 'Down' : hasDegraded ? 'Degraded' : 'Healthy';

    const affectedPanels = [...new Set(openIncidents.flatMap((i) => i.affectedPanels))];
    const affectedServices = [...new Set(openIncidents.map((i) => i.affectedService))];

    return {
      environment: env,
      range: rangeKey,
      overallStatus,
      currentReleaseVersion: this.httpTelemetry.releaseVersion,
      lastRefreshedAt: new Date().toISOString(),
      activeIncidentsCount: openIncidents.length,
      affectedServices,
      affectedPanels,
      components,
      traffic: this.httpTelemetry.getTrafficSummary(windowSeconds, { totalRequests, totalEdgeRequests }),
      errorRatePercent: errorRate,
      openIncidents,
      latestProbes,
    };
  }

  async getInfrastructure(environment?: string) {
    const env = this.resolveEnv(environment);
    const snapshots = await this.prisma.infraSnapshot.findMany({
      where: { environment: env },
      orderBy: { collectedAt: 'desc' },
      take: 20,
    });

    const latest = snapshots[0] ?? null;
    let estimatedHoursToDiskCapacity: number | null = null;
    if (snapshots.length >= 2 && latest?.diskUsedBytes && latest?.diskTotalBytes) {
      const oldest = snapshots[snapshots.length - 1]!;
      if (oldest.diskUsedBytes) {
        const dtHours = Math.max(0.01, (latest.collectedAt.getTime() - oldest.collectedAt.getTime()) / 3600_000);
        const growthPerHour = Number(latest.diskUsedBytes - oldest.diskUsedBytes) / dtHours;
        const threshold95 = Number(latest.diskTotalBytes) * 0.95;
        const remaining = threshold95 - Number(latest.diskUsedBytes);
        if (growthPerHour > 0 && remaining > 0) {
          estimatedHoursToDiskCapacity = Number((remaining / growthPerHour).toFixed(1));
        }
      }
    }

    return {
      environment: env,
      source: 'OS_HOST_COLLECTOR + REDIS_INFO + OUTBOX_TABLE',
      resolution: '30s',
      stale: this.computeStale(latest?.collectedAt),
      lastCollectedAt: latest?.collectedAt.toISOString() ?? null,
      estimatedHoursToDiskCapacity,
      latest: latest
        ? {
            ...latest,
            memoryUsedBytes: Number(latest.memoryUsedBytes),
            memoryTotalBytes: Number(latest.memoryTotalBytes),
            diskUsedBytes: latest.diskUsedBytes ? Number(latest.diskUsedBytes) : null,
            diskTotalBytes: latest.diskTotalBytes ? Number(latest.diskTotalBytes) : null,
          }
        : null,
      instances: latest
        ? [
            {
              instanceId: latest.instanceId,
              status: latest.status,
              cpuPercent: latest.cpuPercent,
              memoryUsedBytes: Number(latest.memoryUsedBytes),
              memoryTotalBytes: Number(latest.memoryTotalBytes),
              uptimeSeconds: latest.uptimeSeconds,
              restarts: latest.restarts,
            },
          ]
        : [],
    };
  }

  async getApis(environment?: string, range?: string) {
    const env = this.resolveEnv(environment);
    const { range: rangeKey, windowSeconds, since } = this.resolveWindow(range);

    const [buckets, releases, clientErrors, probes] = await Promise.all([
      this.prisma.apiRouteMetricBucket.findMany({
        where: { environment: env, bucketStart: { gte: since } },
        orderBy: { bucketStart: 'desc' },
      }),
      this.prisma.telemetryRelease.findMany({
        where: { environment: env },
        orderBy: { deployedAt: 'desc' },
        take: 5,
      }),
      this.prisma.clientErrorTelemetry.findMany({
        where: { environment: env, occurredAt: { gte: since } },
        orderBy: { occurredAt: 'desc' },
        take: 50,
      }),
      this.prisma.syntheticProbeRun.findMany({
        where: { environment: env },
        orderBy: { checkedAt: 'desc' },
        take: 15,
      }),
    ]);

    const routeMap = new Map<
      string,
      {
        method: string;
        routeTemplate: string;
        requests: number;
        edgeRequests: number | null;
        status2xx: number;
        status4xxExpected: number;
        status4xxAuth: number;
        status429: number;
        status5xx: number;
        timeouts: number;
        latencySumMs: number;
        p50Max: number;
        p95Max: number;
        p99Max: number;
        failureSources: Record<string, number>;
        sampleRequestIds: string[];
      }
    >();

    let totalRequests = 0;
    let totalEdgeRequests: number | null = null;

    for (const b of buckets) {
      totalRequests += b.requests;
      if (b.edgeRequests !== null) {
        totalEdgeRequests = (totalEdgeRequests ?? 0) + b.edgeRequests;
      }
      const key = `${b.method} ${b.routeTemplate}`;
      let entry = routeMap.get(key);
      if (!entry) {
        entry = {
          method: b.method,
          routeTemplate: b.routeTemplate,
          requests: 0,
          edgeRequests: b.edgeRequests !== null ? 0 : null,
          status2xx: 0,
          status4xxExpected: 0,
          status4xxAuth: 0,
          status429: 0,
          status5xx: 0,
          timeouts: 0,
          latencySumMs: 0,
          p50Max: 0,
          p95Max: 0,
          p99Max: 0,
          failureSources: {},
          sampleRequestIds: [],
        };
        routeMap.set(key, entry);
      }
      entry.requests += b.requests;
      if (b.edgeRequests !== null) entry.edgeRequests = (entry.edgeRequests ?? 0) + b.edgeRequests;
      entry.status2xx += b.status2xx;
      entry.status4xxExpected += b.status4xxExpected;
      entry.status4xxAuth += b.status4xxAuth;
      entry.status429 += b.status429;
      entry.status5xx += b.status5xx;
      entry.timeouts += b.timeouts;
      entry.latencySumMs += b.latencySumMs;
      entry.p50Max = Math.max(entry.p50Max, b.latencyP50Ms);
      entry.p95Max = Math.max(entry.p95Max, b.latencyP95Ms);
      entry.p99Max = Math.max(entry.p99Max, b.latencyP99Ms);

      const src = (b.failureSources as Record<string, number> | null) ?? {};
      for (const [k, v] of Object.entries(src)) {
        entry.failureSources[k] = (entry.failureSources[k] ?? 0) + v;
      }
      if (Array.isArray(b.sampleRequestIds)) {
        for (const id of b.sampleRequestIds as string[]) {
          if (entry.sampleRequestIds.length < 10 && !entry.sampleRequestIds.includes(id)) {
            entry.sampleRequestIds.push(id);
          }
        }
      }
    }

    // Post-release regression detection: compare current release vs previous release
    const currentRelease = releases[0]?.version ?? this.httpTelemetry.releaseVersion;
    const previousRelease = releases[0]?.previousVersion ?? releases[1]?.version ?? null;
    const regressions = [];

    if (previousRelease) {
      const [curBuckets, prevBuckets] = await Promise.all([
        this.prisma.apiRouteMetricBucket.findMany({ where: { environment: env, releaseVersion: currentRelease } }),
        this.prisma.apiRouteMetricBucket.findMany({ where: { environment: env, releaseVersion: previousRelease } }),
      ]);

      const aggByRoute = (rows: typeof curBuckets) => {
        const m = new Map<string, { req: number; err: number; p95: number; firstFailAt: Date | null }>();
        for (const r of rows) {
          const k = `${r.method} ${r.routeTemplate}`;
          const prev = m.get(k) ?? { req: 0, err: 0, p95: 0, firstFailAt: null };
          prev.req += r.requests;
          prev.err += r.status5xx;
          prev.p95 = Math.max(prev.p95, r.latencyP95Ms);
          if (r.status5xx > 0 && (!prev.firstFailAt || r.bucketStart < prev.firstFailAt)) {
            prev.firstFailAt = r.bucketStart;
          }
          m.set(k, prev);
        }
        return m;
      };

      const curMap = aggByRoute(curBuckets);
      const prevMap = aggByRoute(prevBuckets);
      for (const [routeKey, cur] of curMap.entries()) {
        if (cur.err === 0) continue;
        const base = prevMap.get(routeKey);
        const curRate = cur.req > 0 ? (cur.err / cur.req) * 100 : 0;
        const baseRate = base && base.req > 0 ? (base.err / base.req) * 100 : 0;
        if (curRate > baseRate + 1 || (base && cur.p95 > base.p95 * 1.5)) {
          regressions.push({
            route: routeKey,
            releaseVersion: currentRelease,
            baselineVersion: previousRelease,
            startedFailingAt: cur.firstFailAt?.toISOString() ?? null,
            failureVolume: cur.err,
            sampleSize: cur.req,
            currentErrorRatePercent: Number(curRate.toFixed(2)),
            baselineErrorRatePercent: Number(baseRate.toFixed(2)),
            currentP95Ms: cur.p95,
            baselineP95Ms: base?.p95 ?? 0,
          });
        }
      }
    }

    const routes = [...routeMap.values()]
      .sort((a, b) => b.requests - a.requests)
      .map((r) => ({
        ...r,
        errorRatePercent: r.requests > 0 ? Number(((r.status5xx / r.requests) * 100).toFixed(2)) : 0,
        avgLatencyMs: r.requests > 0 ? Math.round(r.latencySumMs / r.requests) : 0,
      }));

    return {
      environment: env,
      range: rangeKey,
      currentReleaseVersion: currentRelease,
      previousReleaseVersion: previousRelease,
      traffic: this.httpTelemetry.getTrafficSummary(windowSeconds, { totalRequests, totalEdgeRequests }),
      routeInventoryCount: this.httpTelemetry.getRouteInventory().length,
      routeInventory: this.httpTelemetry.getRouteInventory(),
      routes,
      regressions,
      clientErrors,
      syntheticProbes: probes,
    };
  }

  async getDatabase(environment?: string) {
    const env = this.resolveEnv(environment);
    const snapshots = await this.prisma.databaseHealthSnapshot.findMany({
      where: { environment: env },
      orderBy: { collectedAt: 'desc' },
      take: 20,
    });
    const latest = snapshots[0] ?? null;
    return {
      environment: env,
      source: 'POSTGRES_PG_STAT_AND_READINESS',
      resolution: '30s',
      stale: this.computeStale(latest?.collectedAt),
      lastCollectedAt: latest?.collectedAt.toISOString() ?? null,
      latest: latest
        ? {
            ...latest,
            dbSizeBytes: Number(latest.dbSizeBytes),
            freeStorageBytes: latest.freeStorageBytes ? Number(latest.freeStorageBytes) : null,
          }
        : null,
      history: snapshots.map((s) => ({
        collectedAt: s.collectedAt.toISOString(),
        status: s.status,
        latencyMs: s.latencyMs,
        poolActive: s.poolActive,
        poolIdle: s.poolIdle,
        poolWaiting: s.poolWaiting,
        locksWaiting: s.locksWaiting,
      })),
    };
  }

  async getBackups(environment?: string) {
    const env = this.resolveEnv(environment);
    const runs = await this.prisma.backupRestoreRun.findMany({
      where: { environment: env },
      orderBy: { startedAt: 'desc' },
      take: 30,
    });

    const lastSuccessBackup = runs.find((r) => r.kind === 'BACKUP' && r.status === 'SUCCESS') ?? null;
    const lastSuccessRestore = runs.find((r) => r.kind === 'RESTORE_DRILL' && r.status === 'SUCCESS') ?? null;
    const backupAgeSeconds = lastSuccessBackup?.finishedAt
      ? Math.max(0, Math.round((Date.now() - lastSuccessBackup.finishedAt.getTime()) / 1000))
      : null;

    return {
      environment: env,
      policy: {
        name: process.env.BACKUP_POLICY_NAME || 'daily-pg-logical-30d',
        retentionDays: Number(process.env.BACKUP_RETENTION_DAYS || 30),
        targetRpoSeconds: Number(process.env.TARGET_RPO_SECONDS || 86400),
        targetRtoSeconds: Number(process.env.TARGET_RTO_SECONDS || 300),
      },
      lastSuccessfulBackup: lastSuccessBackup
        ? { ...lastSuccessBackup, sizeBytes: lastSuccessBackup.sizeBytes ? Number(lastSuccessBackup.sizeBytes) : null }
        : null,
      backupAgeSeconds,
      latestRestorablePoint: lastSuccessBackup?.finishedAt?.toISOString() ?? null,
      lastValidatedRestore: lastSuccessRestore
        ? { ...lastSuccessRestore, sizeBytes: lastSuccessRestore.sizeBytes ? Number(lastSuccessRestore.sizeBytes) : null }
        : null,
      measuredRpoSeconds: lastSuccessRestore?.rpoSeconds ?? backupAgeSeconds,
      measuredRtoSeconds: lastSuccessRestore?.rtoSeconds ?? null,
      runs: runs.map((r) => ({
        ...r,
        sizeBytes: r.sizeBytes ? Number(r.sizeBytes) : null,
      })),
    };
  }

  async getSecurity(environment?: string) {
    const env = this.resolveEnv(environment);
    const findings = await this.prisma.securityFinding.findMany({
      where: { environment: env },
      orderBy: { lastSeenAt: 'desc' },
    });

    return {
      environment: env,
      signalCoverage: [
        { source: 'Audit Logs (Login, RBAC, Staff)', status: 'CONFIGURED' },
        { source: 'API Rate-Limit & Auth Telemetry', status: 'CONFIGURED' },
        { source: 'TLS Certificate Expiry Probe', status: process.env.PUBLIC_TLS_HOST ? 'CONFIGURED' : 'UNCONFIGURED' },
        { source: 'Edge WAF / CDN Security Events', status: process.env.WAF_TELEMETRY_ENABLED === 'true' ? 'CONFIGURED' : 'UNCONFIGURED' },
      ],
      findings,
    };
  }

  async getIncidents(environment?: string) {
    const env = this.resolveEnv(environment);
    return this.prisma.systemIncident.findMany({
      where: { environment: env },
      orderBy: [{ status: 'asc' }, { lastSeenAt: 'desc' }],
      take: 100,
    });
  }

  async updateIncidentStatus(
    actor: AuthPrincipal,
    id: string,
    body: { status: 'ACKNOWLEDGED' | 'RESOLVED'; note?: string },
  ) {
    const existing = await this.prisma.systemIncident.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Incident not found');

    const now = new Date();
    const updated = await this.prisma.systemIncident.update({
      where: { id },
      data: {
        status: body.status,
        ...(body.status === 'ACKNOWLEDGED' ? { acknowledgedById: actor.userId, acknowledgedAt: now } : {}),
        ...(body.status === 'RESOLVED'
          ? { resolvedById: actor.userId, resolvedAt: now, resolutionNote: body.note?.slice(0, 400) ?? null }
          : {}),
      },
    });

    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: null,
        actorId: actor.userId,
        actorRole: actor.platformStaffRole ?? actor.platformRole,
        sourcePanel: 'MASTER_PANEL',
        action: `SYSTEM_INCIDENT_${body.status}`,
        entityType: 'SYSTEM_INCIDENT',
        entityId: id,
        recordId: id,
        outcome: 'SUCCESS',
        changedFields: ['status'],
        before: { status: existing.status },
        after: { status: body.status, note: body.note ?? null },
        requestId: randomUUID(),
      },
    });

    return updated;
  }

  async triggerCollect() {
    await this.httpTelemetry.flush();
    return this.collector.collectAll();
  }

  async triggerProbes() {
    return this.collector.runSyntheticProbes();
  }

  async triggerBackup(actor: AuthPrincipal, environment?: string) {
    const env = this.resolveEnv(environment);
    const run = await this.backupRestore.runBackup(env);
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: null,
        actorId: actor.userId,
        actorRole: actor.platformStaffRole ?? actor.platformRole,
        sourcePanel: 'MASTER_PANEL',
        action: 'SYSTEM_BACKUP_TRIGGERED',
        entityType: 'BACKUP_RESTORE_RUN',
        entityId: run.id,
        recordId: run.id,
        outcome: run.status === 'SUCCESS' ? 'SUCCESS' : 'FAILURE',
        after: { kind: run.kind, status: run.status, environment: env },
        requestId: randomUUID(),
      },
    });
    return { ...run, sizeBytes: run.sizeBytes ? Number(run.sizeBytes) : null };
  }

  async triggerRestoreDrill(actor: AuthPrincipal, environment?: string) {
    const env = this.resolveEnv(environment);
    const run = await this.backupRestore.runRestoreDrill(env);
    await this.prisma.auditLog.create({
      data: {
        id: randomUUID(),
        businessId: null,
        actorId: actor.userId,
        actorRole: actor.platformStaffRole ?? actor.platformRole,
        sourcePanel: 'MASTER_PANEL',
        action: 'SYSTEM_RESTORE_DRILL_TRIGGERED',
        entityType: 'BACKUP_RESTORE_RUN',
        entityId: run.id,
        recordId: run.id,
        outcome: run.status === 'SUCCESS' ? 'SUCCESS' : 'FAILURE',
        after: {
          kind: run.kind,
          status: run.status,
          rpoSeconds: run.rpoSeconds,
          rtoSeconds: run.rtoSeconds,
          schemaValid: run.schemaValid,
          invariantsPassed: run.invariantsPassed,
        },
        requestId: randomUUID(),
      },
    });
    return { ...run, sizeBytes: run.sizeBytes ? Number(run.sizeBytes) : null };
  }
}
