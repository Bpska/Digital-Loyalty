import { randomUUID } from 'node:crypto';
import { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { PLATFORM_PERMISSIONS_KEY } from '../../common/auth/require-platform-permission.decorator';
import type { AuthPrincipal } from '../../common/http/request-context';
import { BackupRestoreService } from './backup-restore.service';
import { HttpTelemetryService } from './http-telemetry.service';
import { SystemHealthCollectorService } from './system-health-collector.service';
import { SystemHealthQueryService } from './system-health-query.service';

describe('SystemHealth End-to-End Verification (Integration)', () => {
  let prisma: PrismaService;
  let httpTelemetry: HttpTelemetryService;
  let backupRestore: BackupRestoreService;
  let collector: SystemHealthCollectorService;
  let query: SystemHealthQueryService;
  let testEnv: string;
  const adminActorId = randomUUID();

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    httpTelemetry = new HttpTelemetryService(prisma);
    backupRestore = new BackupRestoreService(prisma);
    collector = new SystemHealthCollectorService(prisma, httpTelemetry);
    query = new SystemHealthQueryService(prisma, httpTelemetry, collector, backupRestore);
    testEnv = 'staging';
  });

  afterAll(async () => {
    await prisma.apiRouteMetricBucket.deleteMany({ where: { environment: testEnv } });
    await prisma.telemetryRelease.deleteMany({ where: { environment: testEnv } });
    await prisma.backupRestoreRun.deleteMany({ where: { environment: testEnv } });
    await prisma.infraSnapshot.deleteMany({ where: { environment: testEnv } });
    await prisma.databaseHealthSnapshot.deleteMany({ where: { environment: testEnv } });
    await prisma.systemIncident.deleteMany({ where: { environment: testEnv } });
    await prisma.auditLog.deleteMany({ where: { actorId: adminActorId } });
    await prisma.$disconnect();
  });

  const adminPrincipal = (): AuthPrincipal => ({
    userId: adminActorId,
    sessionId: randomUUID(),
    platformRole: 'SUPER_ADMIN',
    platformStaffRole: 'SUPER_ADMIN',
    platformPermissions: ['health:read', 'health:manage'],
  });

  it('tracks known request counts, excludes health probes, attributes 500/timeouts, and detects post-release regressions', async () => {
    // Health probes must be excluded
    httpTelemetry.record({
      method: 'GET',
      routeTemplate: '/api/v1/health/ready',
      statusCode: 200,
      durationMs: 2,
    });
    expect(httpTelemetry.getTrafficSummary(60, { totalRequests: 0, totalEdgeRequests: null }).lastCompleteSecond.backendRequests).toBe(0);

    // Seed baseline release v1.0.0 and regressed release v1.1.0
    const tBase = new Date(Date.now() - 20 * 60_000);
    const tCur = new Date(Date.now() - 5 * 60_000);
    await prisma.telemetryRelease.createMany({
      data: [
        { id: randomUUID(), environment: testEnv, version: 'v1.0.0', deployedAt: tBase },
        { id: randomUUID(), environment: testEnv, version: 'v1.1.0', previousVersion: 'v1.0.0', deployedAt: tCur },
      ],
      skipDuplicates: true,
    });

    await prisma.apiRouteMetricBucket.createMany({
      data: [
        {
          id: randomUUID(),
          environment: testEnv,
          releaseVersion: 'v1.0.0',
          bucketStart: tBase,
          method: 'POST',
          routeTemplate: '/api/v1/orders',
          requests: 100,
          edgeRequests: 100,
          status2xx: 100,
          latencySumMs: 4000,
          latencyP50Ms: 35,
          latencyP95Ms: 80,
          latencyP99Ms: 110,
        },
        {
          id: randomUUID(),
          environment: testEnv,
          releaseVersion: 'v1.1.0',
          bucketStart: tCur,
          method: 'POST',
          routeTemplate: '/api/v1/orders',
          requests: 50,
          edgeRequests: 52,
          status2xx: 38,
          status4xxAuth: 2,
          status5xx: 10,
          timeouts: 2,
          latencySumMs: 12000,
          latencyP50Ms: 120,
          latencyP95Ms: 450,
          latencyP99Ms: 900,
          failureSources: { BACKEND: 8, EDGE: 2 },
          sampleRequestIds: ['req-err-1', 'req-err-2'],
        },
      ],
    });

    const apis = await query.getApis(testEnv, '1h');
    expect(apis.traffic.averageRps.totalRequests).toBe(150);
    expect(apis.regressions).toHaveLength(1);
    expect(apis.regressions[0]!.route).toBe('POST /api/v1/orders');
    expect(apis.regressions[0]!.failureVolume).toBe(10);
    expect(apis.regressions[0]!.currentErrorRatePercent).toBe(20);
    expect(apis.regressions[0]!.baselineErrorRatePercent).toBe(0);
  });

  it('collects infra & database health and detects stale telemetry explicitly', async () => {
    const collected = await collector.collectAll();
    expect(collected.infra.cpuPercent).toBeGreaterThanOrEqual(0);
    expect(collected.db.latencyMs).toBeGreaterThanOrEqual(0);

    // Simulate stale telemetry (> 5 minutes old) in staging
    await prisma.infraSnapshot.create({
      data: {
        id: randomUUID(),
        environment: testEnv,
        instanceId: 'staging-node-1',
        status: 'HEALTHY',
        cpuPercent: 25,
        memoryUsedBytes: 1_000_000n,
        memoryTotalBytes: 4_000_000n,
        uptimeSeconds: 1000,
        dependencies: {},
        collectedAt: new Date(Date.now() - 10 * 60_000),
      },
    });
    const staleInfra = await query.getInfrastructure(testEnv);
    expect(staleInfra.stale).toBe(true);
  });

  it('runs PostgreSQL backup and isolated restore validation drill measuring RPO and RTO', async () => {
    const backup = await query.triggerBackup(adminPrincipal(), testEnv);
    expect(backup.status).toBe('SUCCESS');
    expect(backup.kind).toBe('BACKUP');

    const drill = await query.triggerRestoreDrill(adminPrincipal(), testEnv);
    expect(drill.status).toBe('SUCCESS');
    expect(drill.kind).toBe('RESTORE_DRILL');
    expect(drill.schemaValid).toBe(true);
    expect(drill.invariantsPassed).toBe(true);
    expect(drill.migrationsCount).toBeGreaterThan(0);
    expect(drill.rtoSeconds).toBeGreaterThanOrEqual(1);
    expect(drill.rpoSeconds).toBeGreaterThanOrEqual(0);
  });

  it('deduplicates incidents, audits acknowledge/resolve, and enforces health:read / health:manage RBAC', async () => {
    const inc1 = await collector.raiseOrUpdateIncident({
      environment: testEnv,
      dedupKey: 'simulated-500-spike',
      severity: 'HIGH',
      category: 'API',
      title: 'Simulated API 500 spike on /api/v1/orders',
      affectedService: 'api',
      affectedPanels: ['Customer App', 'Business Panel'],
    });
    const inc2 = await collector.raiseOrUpdateIncident({
      environment: testEnv,
      dedupKey: 'simulated-500-spike',
      severity: 'HIGH',
      category: 'API',
      title: 'Simulated API 500 spike on /api/v1/orders',
      affectedService: 'api',
      affectedPanels: ['Customer App', 'Business Panel'],
    });
    expect(inc2.id).toBe(inc1.id);
    expect(inc2.occurrences).toBe(2);

    const acked = await query.updateIncidentStatus(adminPrincipal(), inc1.id, {
      status: 'ACKNOWLEDGED',
    });
    expect(acked.status).toBe('ACKNOWLEDGED');

    const resolved = await query.updateIncidentStatus(adminPrincipal(), inc1.id, {
      status: 'RESOLVED',
      note: 'Verified fix in staging',
    });
    expect(resolved.status).toBe('RESOLVED');

    // RBAC: business account rejected (403); support with health:read allowed; health:manage required for mutations
    const reflector = new Reflector();
    jest.spyOn(reflector, 'getAllAndOverride').mockImplementation((key) => {
      if (key === PLATFORM_PERMISSIONS_KEY) return ['health:manage'];
      return undefined;
    });
    const guard = new SuperAdminGuard(reflector);
    const makeCtx = (principal: AuthPrincipal): ExecutionContext =>
      ({
        getHandler: () => ({}),
        getClass: () => ({}),
        switchToHttp: () => ({ getRequest: () => ({ context: { principal } }) }),
      }) as never;

    expect(() =>
      guard.canActivate(makeCtx({ userId: 'biz-1', sessionId: 's1', platformRole: 'NONE' })),
    ).toThrow(DomainException);

    expect(() =>
      guard.canActivate(
        makeCtx({
          userId: 'sup-1',
          sessionId: 's2',
          platformRole: 'SUPPORT',
          platformStaffRole: 'SUPPORT',
          platformPermissions: ['health:read'],
        }),
      ),
    ).toThrow(DomainException);

    expect(guard.canActivate(makeCtx(adminPrincipal()))).toBe(true);
  });
});
