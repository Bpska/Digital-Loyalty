import { randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';
import { ActivityService } from '../activity/activity.service';
import { BackupRestoreService } from '../system-health/backup-restore.service';
import { PrivacyService } from './privacy.service';

describe('Staging Integration: Privacy, Backup Tombstones & Dual Incident Workflows', () => {
  const prisma = new PrismaService();
  const privacy = new PrivacyService(prisma);
  const activity = new ActivityService(prisma, privacy);
  const backupRestore = new BackupRestoreService(prisma);

  const testUserId = randomUUID();
  const testAdminId = randomUUID();
  const testEmail = `privacy-staging-${Date.now()}@heylane.in`;
  let certInId = '';
  let dpdpId = '';

  beforeAll(async () => {
    await prisma.$connect();
    await prisma.user.create({
      data: {
        id: testUserId,
        name: 'Privacy Staging Customer',
        email: testEmail,
        phone: `+9198${String(Date.now()).slice(-8)}`,
        personRole: 'CUSTOMER',
        isActive: true,
      },
    });
  });

  afterAll(async () => {
    await prisma.privacyTombstone.deleteMany({ where: { userId: testUserId } });
    await prisma.privacyRequest.deleteMany({ where: { userId: testUserId } });
    await prisma.privacyConsentEvent.deleteMany({ where: { userId: testUserId } });
    await prisma.privacyConsent.deleteMany({ where: { userId: testUserId } });
    await prisma.user.deleteMany({ where: { id: testUserId } });
    if (certInId || dpdpId) {
      await prisma.complianceIncident.deleteMany({
        where: { id: { in: [certInId, dpdpId].filter(Boolean) } },
      });
    }
    await prisma.$disconnect();
  });

  it('blocks analytics when declined, purges on withdrawal, preserves erasure across backup restore, and exercises both incident workflows', async () => {
    // 1. Declined by default -> activity ingestion drops events
    const declinedScreen = await activity.recordScreenEvents(testUserId, [
      {
        eventId: `scr-${Date.now()}`,
        clientSessionId: 'sess-staging',
        screenName: 'HotelBooking',
        activeDurationMs: 2500,
        startedAt: new Date().toISOString(),
        endedAt: new Date().toISOString(),
      },
    ]);
    expect(declinedScreen).toMatchObject({ accepted: 0, skippedReason: 'CONSENT_REQUIRED' });

    // 2. Grant consent -> events accepted
    await privacy.updateCustomerConsents(
      testUserId,
      { screen_time_analytics: true, cart_funnel_analytics: true },
      { source: 'STAGING_TEST' },
    );
    const grantedScreen = await activity.recordScreenEvents(testUserId, [
      {
        eventId: `scr-granted-${Date.now()}`,
        clientSessionId: 'sess-staging',
        screenName: 'HotelBooking',
        activeDurationMs: 3000,
        startedAt: new Date().toISOString(),
        endedAt: new Date().toISOString(),
      },
    ]);
    expect(grantedScreen.accepted).toBe(1);

    // 3. Withdraw consent -> purges stored activity & records tombstone
    await privacy.updateCustomerConsents(
      testUserId,
      { screen_time_analytics: false, cart_funnel_analytics: false },
      { source: 'STAGING_TEST' },
    );
    const remainingScreens = await prisma.mobileActivityEvent.count({ where: { customerId: testUserId } });
    expect(remainingScreens).toBe(0);

    // 4. Erase account -> records ACCOUNT_DELETED tombstone
    const erased = await privacy.eraseCustomerAccount(testUserId, 'Staging DPDP erasure verification');
    expect(erased.deleted).toBe(true);

    // 5. Run Backup & Isolated Restore Drill -> deleted account & withdrawn consents MUST NOT reactivate
    const backup = await backupRestore.runBackup('staging');
    expect(backup.status).toBe('SUCCESS');

    const drill = await backupRestore.runRestoreDrill('staging');
    expect(drill.status).toBe('SUCCESS');
    expect(drill.invariantsPassed).toBe(true);
    expect(drill.details).toMatchObject({
      reactivatedDeletedUsers: 0,
      reactivatedWithdrawnConsents: 0,
      tombstonesEnforced: true,
    });

    // 6. Exercise CERT-In (6h) and DPDP (72h) incident reporting workflows in staging
    const certIn = await privacy.createComplianceIncident(testAdminId, {
      environment: 'staging',
      regime: 'CERT_IN',
      category: 'Data Leak',
      severity: 'HIGH',
      title: 'Staging CERT-In 6h Workflow Drill',
      description: 'Verification drill for CERT-In Directions 2022',
      affectedServices: ['apps/api', 'postgres'],
    });
    certInId = certIn.id;
    const certInReported = await privacy.advanceComplianceIncident(testAdminId, certIn.id, {
      status: 'REPORTED',
      regulatorReference: 'CERTIN-STAGING-001',
    });
    expect(certInReported.status).toBe('REPORTED');
    expect(certInReported.reportedAt).toBeInstanceOf(Date);

    const dpdp = await privacy.createComplianceIncident(testAdminId, {
      environment: 'staging',
      regime: 'DPDP_BREACH',
      category: 'Unauthorized disclosure of personal data',
      severity: 'CRITICAL',
      title: 'Staging DPDP 72h Breach Workflow Drill',
      description: 'Verification drill for DPDP Act s.8(6) & Rules 2025 Rule 7',
      affectedServices: ['apps/api'],
      affectedUserCount: 1,
      personalDataAffected: true,
    });
    dpdpId = dpdp.id;
    await privacy.advanceComplianceIncident(testAdminId, dpdp.id, {
      status: 'REPORTED',
      regulatorReference: 'DPBI-STAGING-001',
    });
    const dpdpNotified = await privacy.advanceComplianceIncident(testAdminId, dpdp.id, {
      status: 'USER_NOTIFIED',
    });
    expect(dpdpNotified.status).toBe('USER_NOTIFIED');
    expect(dpdpNotified.usersNotifiedAt).toBeInstanceOf(Date);
  }, 30000);
});
