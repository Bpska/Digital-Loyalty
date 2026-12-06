import { createHash, randomUUID } from 'node:crypto';
import { HttpStatus, Injectable, Optional } from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { RedisCacheService } from '../../infrastructure/redis/redis-cache.service';
import {
  CERT_IN_CATEGORIES,
  DPDP_BREACH_CATEGORIES,
  GRIEVANCE_OFFICER,
  OPTIONAL_PRIVACY_PURPOSES,
  OptionalPrivacyPurpose,
  PRIVACY_POLICY_VERSION,
  PRIVACY_PURPOSE_META,
  RETENTION_POLICIES,
} from './privacy.constants';

function sha256OrNull(value?: string | null): string | null {
  if (!value || !value.trim()) return null;
  return createHash('sha256').update(value.trim().toLowerCase()).digest('hex');
}

@Injectable()
export class PrivacyService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: RedisCacheService,
  ) {}

  async hasConsent(userId: string, purpose: OptionalPrivacyPurpose): Promise<boolean> {
    if (!userId) return false;
    const record = await this.prisma.privacyConsent.findUnique({
      where: { userId_purpose: { userId, purpose } },
      select: { granted: true },
    });
    return record?.granted === true;
  }

  async getCustomerPrivacyCenter(userId: string) {
    const [consents, requests, activityCount, cartCount, bookingsCount, devicesCount] = await Promise.all([
      this.prisma.privacyConsent.findMany({ where: { userId } }),
      this.prisma.privacyRequest.findMany({
        where: { userId },
        orderBy: { requestedAt: 'desc' },
        take: 20,
      }),
      this.prisma.mobileActivityEvent.count({ where: { customerId: userId } }),
      this.prisma.cartFunnelItem.count({ where: { customerId: userId } }),
      this.prisma.hotelBooking.count({ where: { customerUserId: userId } }),
      this.prisma.device.count({ where: { userId } }),
    ]);

    const byPurpose = new Map(consents.map((c) => [c.purpose, c]));
    return {
      policyVersion: PRIVACY_POLICY_VERSION,
      grievanceOfficer: GRIEVANCE_OFFICER,
      essentialProcessing: {
        purpose: 'essential_service',
        label: 'Core Account, Bookings & Statutory Billing',
        description: 'Required to authenticate your account, fulfill hotel/salon bookings, and issue GST invoices.',
        legalBasis: 'Contractual Necessity / Statutory Obligation (DPDP Act s.7)',
        granted: true,
        canWithdraw: false,
      },
      consents: OPTIONAL_PRIVACY_PURPOSES.map((purpose) => {
        const meta = PRIVACY_PURPOSE_META[purpose];
        const row = byPurpose.get(purpose);
        return {
          purpose,
          label: meta.label,
          description: meta.description,
          legalBasis: meta.legalBasis,
          granted: row?.granted ?? false,
          policyVersion: row?.policyVersion ?? PRIVACY_POLICY_VERSION,
          grantedAt: row?.grantedAt ?? null,
          withdrawnAt: row?.withdrawnAt ?? null,
          updatedAt: row?.updatedAt ?? null,
        };
      }),
      retentionPolicies: RETENTION_POLICIES,
      dataSummary: {
        screenTimeEvents: activityCount,
        cartFunnelItems: cartCount,
        hotelBookings: bookingsCount,
        registeredDevices: devicesCount,
      },
      requests,
    };
  }

  async updateCustomerConsents(
    userId: string,
    updates: Record<string, boolean>,
    meta: { source?: string; ipAddress?: string; userAgent?: string; policyVersion?: string },
  ) {
    const now = new Date();
    const policyVersion = meta.policyVersion || PRIVACY_POLICY_VERSION;
    const source = (meta.source || 'MOBILE').slice(0, 32);
    const withdrawnAnalytics: string[] = [];

    for (const [purpose, granted] of Object.entries(updates)) {
      if (!(OPTIONAL_PRIVACY_PURPOSES as readonly string[]).includes(purpose)) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          `Unknown privacy consent purpose: ${purpose}`,
          HttpStatus.BAD_REQUEST,
        );
      }

      await this.prisma.privacyConsent.upsert({
        where: { userId_purpose: { userId, purpose } },
        create: {
          id: randomUUID(),
          userId,
          purpose,
          granted: Boolean(granted),
          policyVersion,
          source,
          ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
          userAgent: meta.userAgent?.slice(0, 256) ?? null,
          grantedAt: granted ? now : null,
          withdrawnAt: granted ? null : now,
        },
        update: {
          granted: Boolean(granted),
          policyVersion,
          source,
          ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
          userAgent: meta.userAgent?.slice(0, 256) ?? null,
          ...(granted ? { grantedAt: now, withdrawnAt: null } : { withdrawnAt: now }),
        },
      });

      await this.prisma.privacyConsentEvent.create({
        data: {
          id: randomUUID(),
          userId,
          purpose,
          action: granted ? 'GRANTED' : 'WITHDRAWN',
          policyVersion,
          source,
          ipAddress: meta.ipAddress?.slice(0, 64) ?? null,
        },
      });

      if (!granted) {
        withdrawnAnalytics.push(purpose);
        if (purpose === 'screen_time_analytics') {
          await this.prisma.mobileActivityEvent.deleteMany({ where: { customerId: userId } });
        }
        if (purpose === 'cart_funnel_analytics') {
          await this.prisma.cartFunnelEvent.deleteMany({ where: { customerId: userId } });
          await this.prisma.cartFunnelItem.deleteMany({ where: { customerId: userId } });
        }
      }
    }

    if (withdrawnAnalytics.length > 0) {
      await this.prisma.privacyTombstone.create({
        data: {
          id: randomUUID(),
          userId,
          erasureType: 'CONSENT_WITHDRAWN',
          withdrawnPurposes: withdrawnAnalytics,
          reason: `Customer withdrew consent for: ${withdrawnAnalytics.join(', ')}`,
        },
      });
    }

    return this.getCustomerPrivacyCenter(userId);
  }

  async exportCustomerData(userId: string) {
    const [user, consents, consentEvents, bookings, wallets, devices, requests] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          personRole: true,
          isActive: true,
          emailVerifiedAt: true,
          phoneVerifiedAt: true,
          createdAt: true,
        },
      }),
      this.prisma.privacyConsent.findMany({ where: { userId } }),
      this.prisma.privacyConsentEvent.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      }),
      this.prisma.hotelBooking.findMany({
        where: { customerUserId: userId },
        select: {
          id: true,
          bookingNumber: true,
          status: true,
          checkIn: true,
          checkOut: true,
          grandTotal: true,
          guestName: true,
          guestEmail: true,
          guestPhone: true,
          createdAt: true,
        },
      }),
      this.prisma.loyaltyWallet.findMany({
        where: { customerId: userId },
        select: { id: true, businessId: true, pointsBalance: true, lifetimeEarned: true, updatedAt: true },
      }),
      this.prisma.device.findMany({
        where: { userId },
        select: { id: true, deviceId: true, platform: true, appVersion: true, lastSeenAt: true },
      }),
      this.prisma.privacyRequest.findMany({ where: { userId }, orderBy: { requestedAt: 'desc' } }),
    ]);

    if (!user) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', HttpStatus.NOT_FOUND);
    }

    const now = new Date();
    const exportRequest = await this.prisma.privacyRequest.create({
      data: {
        id: randomUUID(),
        userId,
        requestType: 'ACCESS_EXPORT',
        status: 'COMPLETED',
        details: 'Self-service DPDP Act s.11 personal data export',
        requestedAt: now,
        completedAt: now,
      },
    });

    return {
      exportedAt: now.toISOString(),
      policyVersion: PRIVACY_POLICY_VERSION,
      requestId: exportRequest.id,
      profile: user,
      consents,
      consentHistory: consentEvents,
      bookings,
      loyaltyWallets: wallets,
      devices,
      privacyRequests: requests,
    };
  }

  async eraseCustomerAccount(userId: string, reason = 'Customer requested DPDP account erasure') {
    const now = new Date();
    const purgeAfter = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, phone: true },
    });
    if (!user) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'User not found', HttpStatus.NOT_FOUND);
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.authSession.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: now, revokeReason: 'ACCOUNT_ERASURE_REQUESTED' },
      });
      await tx.device.deleteMany({ where: { userId } });
      await tx.mobileActivityEvent.deleteMany({ where: { customerId: userId } });
      await tx.cartFunnelEvent.deleteMany({ where: { customerId: userId } });
      await tx.cartFunnelItem.deleteMany({ where: { customerId: userId } });

      for (const purpose of OPTIONAL_PRIVACY_PURPOSES) {
        await tx.privacyConsent.upsert({
          where: { userId_purpose: { userId, purpose } },
          create: {
            id: randomUUID(),
            userId,
            purpose,
            granted: false,
            policyVersion: PRIVACY_POLICY_VERSION,
            source: 'ERASURE',
            withdrawnAt: now,
          },
          update: {
            granted: false,
            withdrawnAt: now,
          },
        });
      }

      await tx.hotelBooking.updateMany({
        where: { customerUserId: userId },
        data: {
          guestName: 'Deleted User',
          guestEmail: null,
          guestPhone: 'REDACTED',
        },
      });

      await tx.user.update({
        where: { id: userId },
        data: {
          isActive: false,
          deletedAt: now,
          purgeAfter,
        },
      });

      await tx.privacyTombstone.create({
        data: {
          id: randomUUID(),
          userId,
          emailHash: sha256OrNull(user.email),
          phoneHash: sha256OrNull(user.phone),
          erasureType: 'ACCOUNT_DELETED',
          withdrawnPurposes: [...OPTIONAL_PRIVACY_PURPOSES],
          reason: reason.slice(0, 240),
        },
      });

      await tx.privacyRequest.create({
        data: {
          id: randomUUID(),
          userId,
          requestType: 'ERASURE',
          status: 'COMPLETED',
          details: reason,
          resolutionNote: 'Sessions revoked, FCM devices removed, analytics purged, tombstone recorded, hard purge scheduled.',
          requestedAt: now,
          completedAt: now,
        },
      });
    });

    if (this.cache) {
      await this.cache.delPattern(`customer:${userId}:*`).catch(() => {});
    }

    return {
      deleted: true,
      userId,
      purgeAfter: purgeAfter.toISOString(),
      processorsNotified: ['fcm_devices_deregistered', 'redis_cache_cleared', 'tombstone_recorded'],
    };
  }

  async submitGrievance(userId: string, details: string, requestType: 'GRIEVANCE' | 'CORRECTION' = 'GRIEVANCE') {
    const now = new Date();
    const dueAt = new Date(now.getTime() + GRIEVANCE_OFFICER.resolutionSlaDays * 24 * 60 * 60 * 1000);
    return this.prisma.privacyRequest.create({
      data: {
        id: randomUUID(),
        userId,
        requestType,
        status: 'OPEN',
        details: details.trim(),
        requestedAt: now,
        dueAt,
      },
    });
  }

  // ── Master Panel Privacy & Compliance ───────────────────────────────────────

  async getAdminComplianceOverview() {
    const [
      grantedScreen,
      grantedCart,
      openRequests,
      totalRequests,
      tombstonesCount,
      openCertIn,
      openDpdp,
      recentConsents,
    ] = await Promise.all([
      this.prisma.privacyConsent.count({ where: { purpose: 'screen_time_analytics', granted: true } }),
      this.prisma.privacyConsent.count({ where: { purpose: 'cart_funnel_analytics', granted: true } }),
      this.prisma.privacyRequest.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
      this.prisma.privacyRequest.count(),
      this.prisma.privacyTombstone.count(),
      this.prisma.complianceIncident.count({ where: { regime: 'CERT_IN', status: { not: 'RESOLVED' } } }),
      this.prisma.complianceIncident.count({ where: { regime: 'DPDP_BREACH', status: { not: 'RESOLVED' } } }),
      this.prisma.privacyConsentEvent.findMany({
        orderBy: { createdAt: 'desc' },
        take: 25,
        include: { user: { select: { id: true, name: true, email: true } } },
      }),
    ]);

    return {
      policyVersion: PRIVACY_POLICY_VERSION,
      grievanceOfficer: GRIEVANCE_OFFICER,
      retentionPolicies: RETENTION_POLICIES,
      certInCategories: CERT_IN_CATEGORIES,
      dpdpCategories: DPDP_BREACH_CATEGORIES,
      stats: {
        screenTimeOptIns: grantedScreen,
        cartFunnelOptIns: grantedCart,
        openPrivacyRequests: openRequests,
        totalPrivacyRequests: totalRequests,
        erasureTombstones: tombstonesCount,
        openCertInIncidents: openCertIn,
        openDpdpIncidents: openDpdp,
      },
      recentConsentEvents: recentConsents,
    };
  }

  async listPrivacyRequests(status?: string, requestType?: string) {
    return this.prisma.privacyRequest.findMany({
      where: {
        ...(status ? { status } : {}),
        ...(requestType ? { requestType } : {}),
      },
      include: { user: { select: { id: true, name: true, email: true, phone: true, deletedAt: true } } },
      orderBy: { requestedAt: 'desc' },
      take: 100,
    });
  }

  async processPrivacyRequest(
    adminId: string,
    id: string,
    dto: { status: 'IN_PROGRESS' | 'COMPLETED' | 'REJECTED'; resolutionNote?: string },
  ) {
    const existing = await this.prisma.privacyRequest.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Privacy request not found', HttpStatus.NOT_FOUND);
    }

    if (dto.status === 'COMPLETED' && existing.requestType === 'ERASURE' && existing.userId) {
      await this.eraseCustomerAccount(existing.userId, dto.resolutionNote || 'Processed by Master Panel Privacy Admin');
    }

    return this.prisma.privacyRequest.update({
      where: { id },
      data: {
        status: dto.status,
        processedById: adminId,
        resolutionNote: dto.resolutionNote?.slice(0, 500) ?? existing.resolutionNote,
        completedAt: dto.status === 'COMPLETED' || dto.status === 'REJECTED' ? new Date() : null,
      },
    });
  }

  async runRetentionSweep() {
    const now = new Date();
    const activityCutoff = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    const kycCutoff = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);

    const expiredUsers = await this.prisma.user.findMany({
      where: { deletedAt: { not: null }, purgeAfter: { lte: now } },
      select: { id: true },
    });

    let purgedUsers = 0;
    for (const u of expiredUsers) {
      await this.prisma.$transaction(async (tx) => {
        await tx.authSession.deleteMany({ where: { userId: u.id } });
        await tx.device.deleteMany({ where: { userId: u.id } });
        await tx.otpChallenge.deleteMany({ where: { userId: u.id } });
        await tx.mobileActivityEvent.deleteMany({ where: { customerId: u.id } });
        await tx.cartFunnelEvent.deleteMany({ where: { customerId: u.id } });
        await tx.cartFunnelItem.deleteMany({ where: { customerId: u.id } });
        await tx.user.update({
          where: { id: u.id },
          data: {
            email: null,
            phone: null,
            name: 'Purged User',
            passwordHash: null,
            avatarKey: null,
            isActive: false,
          },
        });
      });
      purgedUsers += 1;
    }

    const [deletedActivity, deletedCartEvents, deletedCartItems, deletedKyc, deletedGrc] = await Promise.all([
      this.prisma.mobileActivityEvent.deleteMany({ where: { createdAt: { lt: activityCutoff } } }),
      this.prisma.cartFunnelEvent.deleteMany({ where: { occurredAt: { lt: activityCutoff } } }),
      this.prisma.cartFunnelItem.deleteMany({ where: { lastActivityAt: { lt: activityCutoff } } }),
      this.prisma.hotelGuestKycRecord.deleteMany({ where: { createdAt: { lt: kycCutoff } } }),
      this.prisma.hotelDigitalGrcRecord.deleteMany({ where: { createdAt: { lt: kycCutoff } } }),
    ]);

    return {
      executedAt: now.toISOString(),
      purgedExpiredUsers: purgedUsers,
      deletedActivityEvents: deletedActivity.count,
      deletedCartEvents: deletedCartEvents.count,
      deletedCartItems: deletedCartItems.count,
      deletedExpiredKycRecords: deletedKyc.count,
      deletedExpiredGrcRecords: deletedGrc.count,
    };
  }

  // ── Dual Incident Reporting Workflows (CERT-In 6h & DPDP 72h) ───────────────

  async listComplianceIncidents(regime?: string, status?: string) {
    return this.prisma.complianceIncident.findMany({
      where: {
        ...(regime ? { regime } : {}),
        ...(status ? { status } : {}),
      },
      orderBy: { detectedAt: 'desc' },
      take: 100,
    });
  }

  async createComplianceIncident(
    actorId: string,
    dto: {
      environment?: string;
      regime: 'CERT_IN' | 'DPDP_BREACH';
      category: string;
      severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
      title: string;
      description: string;
      affectedServices?: string[];
      affectedUserCount?: number;
      personalDataAffected?: boolean;
      remediationSteps?: string;
    },
  ) {
    const now = new Date();
    const isCertIn = dto.regime === 'CERT_IN';
    const certInDueAt = isCertIn ? new Date(now.getTime() + 6 * 60 * 60 * 1000) : null;
    const dpbiDueAt = !isCertIn ? new Date(now.getTime() + 72 * 60 * 60 * 1000) : null;

    const reportPayload = isCertIn
      ? {
          regulator: 'CERT-In (Indian Computer Emergency Response Team)',
          mandate: 'CERT-In Directions dated 28.04.2022 under s.70B(6) IT Act, 2000',
          slaHours: 6,
          dueAt: certInDueAt?.toISOString(),
          category: dto.category,
          severity: dto.severity,
          affectedServices: dto.affectedServices ?? [],
          ntpSyncedUtc: now.toISOString(),
        }
      : {
          regulator: 'Data Protection Board of India (DPBI) & Affected Data Principals',
          mandate: 'DPDP Act, 2023 s.8(6) & DPDP Rules, 2025 Rule 7',
          initialIntimation: 'Without delay',
          detailedReportSlaHours: 72,
          dueAt: dpbiDueAt?.toISOString(),
          category: dto.category,
          affectedUserCount: dto.affectedUserCount ?? 0,
          remediationSteps: dto.remediationSteps ?? 'Containment & session revocation initiated',
        };

    return this.prisma.complianceIncident.create({
      data: {
        id: randomUUID(),
        environment: dto.environment || process.env.NODE_ENV || 'staging',
        regime: dto.regime,
        category: dto.category.slice(0, 64),
        severity: dto.severity,
        title: dto.title.slice(0, 220),
        description: dto.description,
        affectedServices: dto.affectedServices ?? [],
        affectedUserCount: dto.affectedUserCount ?? 0,
        personalDataAffected: dto.personalDataAffected ?? !isCertIn,
        status: 'OPEN',
        detectedAt: now,
        certInDueAt,
        dpbiDueAt,
        remediationSteps: dto.remediationSteps ?? null,
        reportPayload,
        createdById: actorId,
      },
    });
  }

  async advanceComplianceIncident(
    actorId: string,
    id: string,
    dto: {
      status: 'ACKNOWLEDGED' | 'REPORTED' | 'USER_NOTIFIED' | 'RESOLVED';
      regulatorReference?: string;
      remediationSteps?: string;
    },
  ) {
    const existing = await this.prisma.complianceIncident.findUnique({ where: { id } });
    if (!existing) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Compliance incident not found', HttpStatus.NOT_FOUND);
    }

    const now = new Date();
    return this.prisma.complianceIncident.update({
      where: { id },
      data: {
        status: dto.status,
        regulatorReference: dto.regulatorReference ?? existing.regulatorReference,
        remediationSteps: dto.remediationSteps ?? existing.remediationSteps,
        ...(dto.status === 'REPORTED' ? { reportedAt: now } : {}),
        ...(dto.status === 'USER_NOTIFIED' ? { usersNotifiedAt: now } : {}),
        ...(dto.status === 'RESOLVED' ? { resolvedAt: now, resolvedById: actorId } : {}),
      },
    });
  }
}
