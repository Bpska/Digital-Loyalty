import { randomUUID } from 'node:crypto';
jest.mock('uuid', () => ({ v7: () => randomUUID() }));
import { sanitizeAuditValue } from '../../common/audit/audit-sanitizer';
import { ActivityService } from '../activity/activity.service';
import { HotelBookingService } from '../hotel/hotel-booking.service';
import { HotelOperationsService } from '../hotel/hotel-operations.service';
import { PrivacyService } from './privacy.service';

describe('India Privacy, Tenancy & Compliance Verification', () => {
  it('redacts PII and secrets in audit payloads', () => {
    const sanitized = sanitizeAuditValue({
      guestName: 'Aarav',
      guestEmail: 'aarav@example.in',
      guestPhone: '+919876543210',
      signatureData: 'data:image/png;base64,AAAA',
      maskedIdNumber: 'XXXX-XXXX-1234',
      fcmToken: 'fcm-secret-token',
      password: 'plain-password',
      otp: '123456',
      ipAddress: '10.0.0.1',
    }) as Record<string, unknown>;

    expect(sanitized.guestEmail).toBe('[REDACTED]');
    expect(sanitized.guestPhone).toBe('[REDACTED]');
    expect(sanitized.signatureData).toBe('[REDACTED]');
    expect(sanitized.maskedIdNumber).toBe('[REDACTED]');
    expect(sanitized.fcmToken).toBe('[REDACTED]');
    expect(sanitized.password).toBe('[REDACTED]');
    expect(sanitized.otp).toBe('[REDACTED]');
    expect(sanitized.ipAddress).toBe('[REDACTED]');
    expect(sanitized.guestName).toBe('Aarav');
  });

  it('drops screen-time and cart-funnel batches when analytics consent is declined or withdrawn', async () => {
    const createMany = jest.fn();
    const prisma: any = {
      privacyConsent: {
        findUnique: jest.fn().mockResolvedValue({ granted: false }),
      },
      mobileActivityEvent: { createMany },
      cartFunnelItem: { findUnique: jest.fn() },
    };
    const privacy = new PrivacyService(prisma);
    const activity = new ActivityService(prisma, privacy);

    const screenRes = await activity.recordScreenEvents('user-1', [
      {
        eventId: 'ev-1',
        clientSessionId: 'sess-1',
        screenName: 'HotelBooking',
        activeDurationMs: 1200,
        startedAt: new Date().toISOString(),
        endedAt: new Date().toISOString(),
      },
    ]);
    const cartRes = await activity.recordCartFunnelEvents('user-1', [
      {
        dedupKey: 'fnl-1',
        cartKey: 'hotel:1',
        cartItemKey: 'room:1',
        itemType: 'HOTEL',
        itemName: 'Deluxe Room',
        stage: 'IN_CART',
        eventType: 'CART_ADD',
        occurredAt: new Date().toISOString(),
      },
    ]);

    expect(screenRes).toMatchObject({ accepted: 0, skippedReason: 'CONSENT_REQUIRED' });
    expect(cartRes).toMatchObject({ accepted: 0, skippedReason: 'CONSENT_REQUIRED' });
    expect(createMany).not.toHaveBeenCalled();
  });

  it('purges activity data and writes CONSENT_WITHDRAWN tombstone on withdrawal', async () => {
    const deleteScreens = jest.fn().mockResolvedValue({ count: 3 });
    const deleteCartEvents = jest.fn().mockResolvedValue({ count: 2 });
    const deleteCartItems = jest.fn().mockResolvedValue({ count: 1 });
    const createTombstone = jest.fn().mockResolvedValue({ id: 't-1' });
    const prisma: any = {
      privacyConsent: {
        upsert: jest.fn().mockResolvedValue({}),
        findMany: jest.fn().mockResolvedValue([]),
      },
      privacyConsentEvent: { create: jest.fn().mockResolvedValue({}) },
      privacyRequest: { findMany: jest.fn().mockResolvedValue([]) },
      privacyTombstone: { create: createTombstone },
      mobileActivityEvent: { deleteMany: deleteScreens, count: jest.fn().mockResolvedValue(0) },
      cartFunnelEvent: { deleteMany: deleteCartEvents },
      cartFunnelItem: { deleteMany: deleteCartItems, count: jest.fn().mockResolvedValue(0) },
      hotelBooking: { count: jest.fn().mockResolvedValue(0) },
      device: { count: jest.fn().mockResolvedValue(0) },
    };
    const privacy = new PrivacyService(prisma);

    await privacy.updateCustomerConsents(
      'user-1',
      { screen_time_analytics: false, cart_funnel_analytics: false },
      { source: 'MOBILE' },
    );

    expect(deleteScreens).toHaveBeenCalledWith({ where: { customerId: 'user-1' } });
    expect(deleteCartEvents).toHaveBeenCalledWith({ where: { customerId: 'user-1' } });
    expect(deleteCartItems).toHaveBeenCalledWith({ where: { customerId: 'user-1' } });
    expect(createTombstone).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          userId: 'user-1',
          erasureType: 'CONSENT_WITHDRAWN',
          withdrawnPurposes: ['screen_time_analytics', 'cart_funnel_analytics'],
        }),
      }),
    );
  });

  it('prevents Business A from querying or creating bookings/folios/tasks on Business B propertyId', async () => {
    const findBookings = jest.fn().mockResolvedValue([]);
    const findFolios = jest.fn().mockResolvedValue([]);
    const findTasks = jest.fn().mockResolvedValue([]);
    const tx: any = {
      hotelBooking: { findMany: findBookings },
      hotelProperty: { findFirst: jest.fn().mockResolvedValue(null) },
      hotelFolio: { findMany: findFolios },
      hotelHousekeepingTask: { findMany: findTasks, findFirst: jest.fn().mockResolvedValue(null) },
      idempotencyKey: { findUnique: jest.fn().mockResolvedValue(null), create: jest.fn().mockResolvedValue({}) },
    };
    const tenants: any = {
      forTenant: jest.fn(async (_bizId: string, fn: (t: any) => Promise<any>) => fn(tx)),
    };
    const bookingSvc = new HotelBookingService({} as any, tenants, {} as any, {} as any);
    const opsSvc = new HotelOperationsService(tenants);

    await bookingSvc.businessBookings('biz-A', 'prop-B');
    expect(findBookings).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ businessId: 'biz-A', propertyId: 'prop-B' }),
      }),
    );

    await expect(
      bookingSvc.createBusinessBooking('biz-A', 'actor-A', 'idem-1', {
        propertyId: 'prop-B',
        roomTypeId: 'rt-1',
        checkIn: '2026-12-10',
        checkOut: '2026-12-11',
        guestName: 'Test',
        guestPhone: '9999999999',
        roomsCount: 1,
      } as any),
    ).rejects.toMatchObject({ code: 'RESOURCE_NOT_FOUND' });

    const folios = await opsSvc.listFolios('biz-A', 'prop-B');
    expect(folios).toEqual([]);
    expect(findFolios).toHaveBeenCalledTimes(1);

    const tasks = await opsSvc.tasks('biz-A', 'prop-B');
    expect(tasks).toEqual([]);
    expect(findTasks).toHaveBeenCalledTimes(1);
  });

  it('creates and advances both CERT-In (6h) and DPDP (72h) compliance incidents', async () => {
    const createdRecords: any[] = [];
    const prisma: any = {
      complianceIncident: {
        create: jest.fn(async ({ data }: any) => {
          createdRecords.push(data);
          return data;
        }),
        findUnique: jest.fn(async ({ where }: any) => createdRecords.find((r) => r.id === where.id)),
        update: jest.fn(async ({ where, data }: any) => {
          const rec = createdRecords.find((r) => r.id === where.id);
          return { ...rec, ...data };
        }),
      },
    };
    const privacy = new PrivacyService(prisma);

    const certIn = await privacy.createComplianceIncident('admin-1', {
      environment: 'staging',
      regime: 'CERT_IN',
      category: 'Data Leak',
      severity: 'HIGH',
      title: 'Staging CERT-In Drill',
      description: 'Simulated unauthorized API probe',
      affectedServices: ['apps/api'],
    });
    expect(certIn.regime).toBe('CERT_IN');
    expect(certIn.certInDueAt).toBeInstanceOf(Date);
    expect(certIn.dpbiDueAt).toBeNull();

    const dpdp = await privacy.createComplianceIncident('admin-1', {
      environment: 'staging',
      regime: 'DPDP_BREACH',
      category: 'Unauthorized disclosure of personal data',
      severity: 'CRITICAL',
      title: 'Staging DPDP Breach Drill',
      description: 'Simulated personal data exposure',
      affectedUserCount: 12,
      personalDataAffected: true,
    });
    expect(dpdp.regime).toBe('DPDP_BREACH');
    expect(dpdp.dpbiDueAt).toBeInstanceOf(Date);
    expect(dpdp.certInDueAt).toBeNull();

    const notified = await privacy.advanceComplianceIncident('admin-1', dpdp.id, {
      status: 'USER_NOTIFIED',
    });
    expect(notified.status).toBe('USER_NOTIFIED');
    expect(notified.usersNotifiedAt).toBeInstanceOf(Date);
  });
});
