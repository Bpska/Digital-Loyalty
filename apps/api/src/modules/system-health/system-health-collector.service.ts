import { Inject, Injectable, Logger, OnModuleDestroy, OnModuleInit, Optional } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import Redis from 'ioredis';
import { randomUUID } from 'node:crypto';
import { statfs } from 'node:fs/promises';
import * as os from 'node:os';
import * as tls from 'node:tls';
import { PrismaService } from '../../database/prisma.service';
import { REDIS_CACHE, REDIS_QUEUE } from '../../infrastructure/redis/redis.tokens';
import { HttpTelemetryService } from './http-telemetry.service';

@Injectable()
export class SystemHealthCollectorService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SystemHealthCollectorService.name);
  private timer?: NodeJS.Timeout;
  private lastCpuSnapshot = os.cpus();

  constructor(
    private readonly prisma: PrismaService,
    private readonly httpTelemetry: HttpTelemetryService,
    @Optional() @Inject(REDIS_CACHE) private readonly redisCache?: Redis,
    @Optional() @Inject(REDIS_QUEUE) private readonly redisQueue?: Redis,
  ) {}

  onModuleInit() {
    this.timer = setInterval(() => void this.collectAll().catch(() => {}), 30_000);
    this.timer.unref();
    setTimeout(() => void this.collectAll().catch(() => {}), 3_000).unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private sampleCpuPercent(): number {
    const current = os.cpus();
    let idleDelta = 0;
    let totalDelta = 0;
    for (let i = 0; i < current.length; i++) {
      const prev = this.lastCpuSnapshot[i]?.times;
      const cur = current[i]?.times;
      if (!prev || !cur) continue;
      const prevTotal = prev.user + prev.nice + prev.sys + prev.idle + prev.irq;
      const curTotal = cur.user + cur.nice + cur.sys + cur.idle + cur.irq;
      idleDelta += cur.idle - prev.idle;
      totalDelta += curTotal - prevTotal;
    }
    this.lastCpuSnapshot = current;
    if (totalDelta <= 0) return 0;
    return Number((100 - (idleDelta / totalDelta) * 100).toFixed(1));
  }

  private async collectRedisInfo(client: Redis | undefined, name: string) {
    if (!client) {
      return { name, status: 'UNKNOWN', configured: false };
    }
    const start = performance.now();
    try {
      if (client.status === 'wait') await client.connect();
      const info = await client.info();
      const latencyMs = Math.round(performance.now() - start);
      const parseVal = (key: string) => {
        const m = info.match(new RegExp(`^${key}:(.+)$`, 'm'));
        return m ? m[1]!.trim() : null;
      };
      const dbSize = await client.dbsize();
      return {
        name,
        status: 'HEALTHY',
        configured: true,
        latencyMs,
        usedMemoryBytes: Number(parseVal('used_memory') ?? 0),
        maxMemoryBytes: Number(parseVal('maxmemory') ?? 0),
        connectedClients: Number(parseVal('connected_clients') ?? 0),
        evictedKeys: Number(parseVal('evicted_keys') ?? 0),
        keyCount: dbSize,
      };
    } catch (err) {
      return {
        name,
        status: 'DOWN',
        configured: true,
        latencyMs: Math.round(performance.now() - start),
        error: err instanceof Error ? err.message.slice(0, 160) : 'Redis unreachable',
      };
    }
  }

  async collectInfraAndDependencies() {
    const env = this.httpTelemetry.environment;
    const cpuPercent = this.sampleCpuPercent();
    const memTotal = BigInt(os.totalmem());
    const memFree = BigInt(os.freemem());
    const memUsed = memTotal - memFree;

    let diskUsed: bigint | null = null;
    let diskTotal: bigint | null = null;
    try {
      const st = await statfs(process.cwd());
      diskTotal = BigInt(st.blocks) * BigInt(st.bsize);
      const diskFree = BigInt(st.bavail) * BigInt(st.bsize);
      diskUsed = diskTotal - diskFree;
    } catch {
      // statfs unavailable on unsupported filesystem
    }

    const [redisCacheInfo, redisQueueInfo, outboxStats] = await Promise.all([
      this.collectRedisInfo(this.redisCache, 'redis-cache'),
      this.collectRedisInfo(this.redisQueue, 'redis-queue'),
      this.prisma.outboxEvent
        .aggregate({
          where: { status: { in: ['PENDING', 'PROCESSING'] } },
          _count: { _all: true },
          _min: { createdAt: true },
        })
        .catch(() => null),
    ]);

    const outboxBacklog = outboxStats?._count?._all ?? 0;
    const oldestPendingAt = outboxStats?._min?.createdAt;
    const oldestJobAgeSec = oldestPendingAt
      ? Math.max(0, Math.round((Date.now() - oldestPendingAt.getTime()) / 1000))
      : 0;

    const dependencies = {
      redisCache: redisCacheInfo,
      redisQueue: redisQueueInfo,
      outboxWorker: {
        name: 'OutboxDispatcherService',
        status: oldestJobAgeSec > 300 ? 'DEGRADED' : 'HEALTHY',
        backlog: outboxBacklog,
        oldestJobAgeSeconds: oldestJobAgeSec,
      },
      objectStorage: {
        name: 'Local Uploads Volume',
        status: diskTotal && diskUsed ? ((Number(diskUsed) / Number(diskTotal)) > 0.9 ? 'DEGRADED' : 'HEALTHY') : 'UNKNOWN',
        path: 'uploads/',
      },
      pushGateway: {
        name: 'Firebase Cloud Messaging',
        status: process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_APPLICATION_CREDENTIALS ? 'HEALTHY' : 'UNKNOWN',
        configured: Boolean(process.env.FIREBASE_PROJECT_ID || process.env.GOOGLE_APPLICATION_CREDENTIALS),
      },
      paymentGateway: {
        name: 'Razorpay',
        status: process.env.RAZORPAY_KEY_ID ? 'HEALTHY' : 'UNKNOWN',
        configured: Boolean(process.env.RAZORPAY_KEY_ID),
      },
    };

    const memRatio = Number(memUsed) / Math.max(1, Number(memTotal));
    const diskRatio = diskTotal && diskUsed ? Number(diskUsed) / Math.max(1, Number(diskTotal)) : 0;

    let status: 'HEALTHY' | 'DEGRADED' | 'DOWN' = 'HEALTHY';
    if (cpuPercent >= 90 || memRatio >= 0.92 || diskRatio >= 0.9) status = 'DEGRADED';
    if (redisCacheInfo.status === 'DOWN' || redisQueueInfo.status === 'DOWN') status = 'DEGRADED';

    return this.prisma.infraSnapshot.create({
      data: {
        id: randomUUID(),
        environment: env,
        instanceId: os.hostname(),
        status,
        cpuPercent,
        memoryUsedBytes: memUsed,
        memoryTotalBytes: memTotal,
        diskUsedBytes: diskUsed,
        diskTotalBytes: diskTotal,
        uptimeSeconds: Math.round(process.uptime()),
        restarts: 0,
        dependencies: dependencies as Prisma.InputJsonValue,
      },
    });
  }

  async collectDatabaseHealth() {
    const env = this.httpTelemetry.environment;
    const start = performance.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      const latencyMs = Math.round(performance.now() - start);

      const [poolRows, dbStatsRows, lockRows, sizeRows, recoveryRows] = await Promise.all([
        this.prisma.$queryRaw<Array<{ state: string | null; wait_event: string | null; cnt: bigint }>>`
          SELECT state, wait_event, count(*) AS cnt
          FROM pg_stat_activity
          WHERE datname = current_database()
          GROUP BY state, wait_event
        `,
        this.prisma.$queryRaw<Array<{ deadlocks: bigint; xact_commit: bigint; xact_rollback: bigint }>>`
          SELECT deadlocks, xact_commit, xact_rollback
          FROM pg_stat_database
          WHERE datname = current_database()
        `,
        this.prisma.$queryRaw<Array<{ cnt: bigint }>>`
          SELECT count(*) AS cnt FROM pg_locks WHERE NOT granted
        `,
        this.prisma.$queryRaw<Array<{ size: bigint }>>`
          SELECT pg_database_size(current_database()) AS size
        `,
        this.prisma.$queryRaw<Array<{ in_recovery: boolean }>>`
          SELECT pg_is_in_recovery() AS in_recovery
        `,
      ]);

      let poolActive = 0;
      let poolIdle = 0;
      let poolWaiting = 0;
      for (const row of poolRows) {
        const c = Number(row.cnt ?? 0);
        if (row.state === 'active') poolActive += c;
        else if (row.state === 'idle' || row.state === 'idle in transaction') poolIdle += c;
        if (row.wait_event) poolWaiting += c;
      }

      const deadlocks = Number(dbStatsRows[0]?.deadlocks ?? 0);
      const locksWaiting = Number(lockRows[0]?.cnt ?? 0);
      const dbSizeBytes = sizeRows[0]?.size ?? 0n;
      const isReplica = Boolean(recoveryRows[0]?.in_recovery);

      let status: 'HEALTHY' | 'DEGRADED' = 'HEALTHY';
      if (latencyMs > 250 || locksWaiting > 5 || poolWaiting > 10) status = 'DEGRADED';

      return await this.prisma.databaseHealthSnapshot.create({
        data: {
          id: randomUUID(),
          environment: env,
          status,
          latencyMs,
          poolActive,
          poolIdle,
          poolWaiting,
          connectionFailures: 0,
          slowQueriesCount: 0,
          locksWaiting,
          deadlocks,
          dbSizeBytes,
          replicationLagMs: isReplica ? 0 : null,
          details: {
            topology: isReplica ? 'REPLICA' : 'SINGLE_PRIMARY',
            replicationNote: isReplica
              ? 'Read replica active'
              : 'Single PostgreSQL primary (no read replica configured in compose.production.yml)',
            xactCommit: Number(dbStatsRows[0]?.xact_commit ?? 0),
            xactRollback: Number(dbStatsRows[0]?.xact_rollback ?? 0),
          } as Prisma.InputJsonValue,
        },
      });
    } catch (err) {
      const latencyMs = Math.round(performance.now() - start);
      const msg = err instanceof Error ? err.message.slice(0, 200) : 'Database unreachable';
      return await this.prisma.databaseHealthSnapshot.create({
        data: {
          id: randomUUID(),
          environment: env,
          status: 'DOWN',
          latencyMs,
          poolActive: 0,
          poolIdle: 0,
          poolWaiting: 0,
          connectionFailures: 1,
          dbSizeBytes: 0n,
          details: { error: msg } as Prisma.InputJsonValue,
        },
      });
    }
  }

  async runSyntheticProbes() {
    const env = this.httpTelemetry.environment;
    const base = `http://127.0.0.1:${process.env.PORT || 4000}/api/v1`;
    const targets = [
      { name: 'API Liveness', url: `${base}/health/live` },
      { name: 'API & Dependencies Readiness', url: `${base}/health/ready` },
      { name: 'Public Availability Lookup', url: `${base}/customer/nearby-branches?limit=1` },
    ];

    const results = [];
    for (const t of targets) {
      const start = performance.now();
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 5_000);
        const res = await fetch(t.url, { signal: controller.signal });
        clearTimeout(timeout);
        const latencyMs = Math.round(performance.now() - start);
        const status = res.ok ? (latencyMs > 1500 ? 'DEGRADED' : 'HEALTHY') : 'DOWN';
        results.push(
          await this.prisma.syntheticProbeRun.create({
            data: {
              id: randomUUID(),
              environment: env,
              probeName: t.name,
              targetUrl: t.url,
              status,
              statusCode: res.status,
              latencyMs,
              errorMessage: res.ok ? null : `HTTP ${res.status}`,
            },
          }),
        );
      } catch (err) {
        const latencyMs = Math.round(performance.now() - start);
        results.push(
          await this.prisma.syntheticProbeRun.create({
            data: {
              id: randomUUID(),
              environment: env,
              probeName: t.name,
              targetUrl: t.url,
              status: 'DOWN',
              latencyMs,
              errorMessage: err instanceof Error ? err.message.slice(0, 240) : 'Probe failed',
            },
          }),
        );
      }
    }

    const httpsHost = process.env.PUBLIC_TLS_HOST;
    if (httpsHost) {
      const tlsResult = await this.checkTlsExpiry(httpsHost);
      results.push(
        await this.prisma.syntheticProbeRun.create({
          data: {
            id: randomUUID(),
            environment: env,
            probeName: 'Public TLS Certificate',
            targetUrl: `https://${httpsHost}`,
            status: tlsResult.daysRemaining !== null && tlsResult.daysRemaining < 14 ? 'DEGRADED' : tlsResult.ok ? 'HEALTHY' : 'DOWN',
            latencyMs: tlsResult.latencyMs,
            errorMessage: tlsResult.error ?? (tlsResult.daysRemaining !== null ? `${tlsResult.daysRemaining}d remaining` : null),
          },
        }),
      );
    }

    return results;
  }

  private checkTlsExpiry(host: string): Promise<{ ok: boolean; daysRemaining: number | null; latencyMs: number; error?: string }> {
    const start = performance.now();
    return new Promise((resolve) => {
      const socket = tls.connect({ host, port: 443, servername: host, timeout: 4000 }, () => {
        const cert = socket.getPeerCertificate();
        socket.end();
        const latencyMs = Math.round(performance.now() - start);
        if (!cert?.valid_to) {
          resolve({ ok: false, daysRemaining: null, latencyMs, error: 'No peer certificate' });
          return;
        }
        const daysRemaining = Math.floor((new Date(cert.valid_to).getTime() - Date.now()) / 86_400_000);
        resolve({ ok: daysRemaining > 0, daysRemaining, latencyMs });
      });
      socket.on('error', (err) => {
        resolve({ ok: false, daysRemaining: null, latencyMs: Math.round(performance.now() - start), error: err.message });
      });
    });
  }

  async collectSecuritySignals() {
    const env = this.httpTelemetry.environment;
    const since24h = new Date(Date.now() - 24 * 3600_000);

    const [loginFailures, authDenials, privChanges] = await Promise.all([
      this.prisma.auditLog.count({ where: { action: 'AUTH_LOGIN_FAILED', createdAt: { gte: since24h } } }),
      this.prisma.auditLog.count({ where: { outcome: 'DENIED', createdAt: { gte: since24h } } }),
      this.prisma.auditLog.count({
        where: {
          entityType: 'PLATFORM_STAFF',
          createdAt: { gte: since24h },
        },
      }),
    ]);

    const signals = [
      {
        signalType: 'REPEATED_LOGIN_FAILURES',
        severity: loginFailures >= 20 ? 'HIGH' : loginFailures >= 5 ? 'MEDIUM' : 'LOW',
        service: 'Identity & Auth API',
        title: `${loginFailures} failed login attempts in the last 24h`,
        source: 'AUDIT_LOGS',
        count: loginFailures,
      },
      {
        signalType: 'AUTHORIZATION_DENIALS',
        severity: authDenials >= 15 ? 'HIGH' : authDenials >= 3 ? 'MEDIUM' : 'LOW',
        service: 'RBAC & Guards',
        title: `${authDenials} denied authorization events in the last 24h`,
        source: 'AUDIT_LOGS',
        count: authDenials,
      },
      {
        signalType: 'PRIVILEGED_STAFF_CHANGES',
        severity: 'INFO',
        service: 'Master Panel Staff',
        title: `${privChanges} internal staff/role changes in the last 24h`,
        source: 'AUDIT_LOGS',
        count: privChanges,
      },
    ];

    for (const s of signals) {
      await this.prisma.securityFinding.upsert({
        where: {
          environment_signalType_service: {
            environment: env,
            signalType: s.signalType,
            service: s.service,
          },
        },
        create: {
          id: randomUUID(),
          environment: env,
          signalType: s.signalType,
          severity: s.severity,
          service: s.service,
          title: s.title,
          source: s.source,
          count: s.count,
          status: s.count > 0 && (s.severity === 'HIGH' || s.severity === 'MEDIUM') ? 'OPEN' : 'RESOLVED',
        },
        update: {
          severity: s.severity,
          title: s.title,
          count: s.count,
          lastSeenAt: new Date(),
        },
      });
    }
  }

  async raiseOrUpdateIncident(input: {
    environment: string;
    dedupKey: string;
    severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
    category: string;
    title: string;
    affectedService: string;
    affectedPanels: string[];
    evidence?: Record<string, unknown>;
  }) {
    const existing = await this.prisma.systemIncident.findUnique({
      where: { environment_dedupKey: { environment: input.environment, dedupKey: input.dedupKey } },
    });

    if (!existing) {
      const created = await this.prisma.systemIncident.create({
        data: {
          id: randomUUID(),
          environment: input.environment,
          dedupKey: input.dedupKey,
          severity: input.severity,
          category: input.category,
          title: input.title,
          affectedService: input.affectedService,
          affectedPanels: input.affectedPanels,
          status: 'OPEN',
          occurrences: 1,
          ...(input.evidence ? { evidence: input.evidence as Prisma.InputJsonValue } : {}),
        },
      });
      void this.sendExternalWebhookAlert(created);
      return created;
    }

    return this.prisma.systemIncident.update({
      where: { id: existing.id },
      data: {
        severity: input.severity,
        title: input.title,
        status: existing.status === 'RESOLVED' ? 'OPEN' : existing.status,
        occurrences: { increment: 1 },
        lastSeenAt: new Date(),
        ...(input.evidence ? { evidence: input.evidence as Prisma.InputJsonValue } : {}),
      },
    });
  }

  private async sendExternalWebhookAlert(incident: {
    id: string;
    severity: string;
    title: string;
    affectedService: string;
    environment: string;
  }) {
    const webhookUrl = process.env.ALERT_WEBHOOK_URL;
    if (!webhookUrl) return;
    try {
      await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          source: 'HeyLane-SystemHealth',
          incidentId: incident.id,
          environment: incident.environment,
          severity: incident.severity,
          service: incident.affectedService,
          title: incident.title,
          timestamp: new Date().toISOString(),
        }),
      });
    } catch {
      // Non-blocking alert delivery
    }
  }

  async evaluateAlertRules(infra: { status: string; cpuPercent: number; diskUsedBytes: bigint | null; diskTotalBytes: bigint | null }, db: { status: string; latencyMs: number }) {
    const env = this.httpTelemetry.environment;

    if (db.status === 'DOWN') {
      await this.raiseOrUpdateIncident({
        environment: env,
        dedupKey: 'db-disconnected',
        severity: 'CRITICAL',
        category: 'DATABASE',
        title: 'PostgreSQL primary database connection failed',
        affectedService: 'postgres',
        affectedPanels: ['API', 'Business Panel', 'Master Panel', 'Mobile App'],
        evidence: { latencyMs: db.latencyMs },
      });
    }

    if (infra.diskTotalBytes && infra.diskUsedBytes) {
      const ratio = Number(infra.diskUsedBytes) / Math.max(1, Number(infra.diskTotalBytes));
      if (ratio >= 0.9) {
        await this.raiseOrUpdateIncident({
          environment: env,
          dedupKey: 'low-disk-space',
          severity: 'HIGH',
          category: 'INFRASTRUCTURE',
          title: `Host disk utilization at ${(ratio * 100).toFixed(1)}%`,
          affectedService: 'host-storage',
          affectedPanels: ['API', 'Uploads'],
          evidence: { usedPercent: Number((ratio * 100).toFixed(1)) },
        });
      }
    }

    if (infra.cpuPercent >= 90) {
      await this.raiseOrUpdateIncident({
        environment: env,
        dedupKey: 'cpu-saturation',
        severity: 'HIGH',
        category: 'INFRASTRUCTURE',
        title: `Sustained host CPU saturation (${infra.cpuPercent}%)`,
        affectedService: 'api-host',
        affectedPanels: ['API', 'Business Panel'],
        evidence: { cpuPercent: infra.cpuPercent },
      });
    }
  }

  async collectAll() {
    const [infra, db] = await Promise.all([
      this.collectInfraAndDependencies(),
      this.collectDatabaseHealth(),
    ]);
    await Promise.all([
      this.collectSecuritySignals(),
      this.evaluateAlertRules(infra, db),
    ]);
    return { infra, db };
  }
}
