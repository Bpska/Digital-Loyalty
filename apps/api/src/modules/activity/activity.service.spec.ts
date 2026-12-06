import { randomUUID } from 'node:crypto';
import { CartFunnelItemType, CartFunnelStatus } from '@prisma/client';
import { DomainException } from '../../common/errors/domain.exception';
import { SuperAdminGuard } from '../../common/auth/super-admin.guard';
import { PrismaService } from '../../database/prisma.service';
import { ActivityService } from './activity.service';

jest.mock('uuid', () => ({ v7: () => require('node:crypto').randomUUID() }));
const uuidv7 = () => randomUUID();

describe('ActivityService & Funnel Tracking (Integration)', () => {
  let prisma: PrismaService;
  let activity: ActivityService;
  let customerId: string;
  let bizA: { id: string; businessCode: string; name: string };
  let bizB: { id: string; businessCode: string; name: string };

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    activity = new ActivityService(prisma);

    customerId = uuidv7();
    await prisma.user.create({
      data: {
        id: customerId,
        name: 'Activity Test Customer',
        email: `act-${customerId.slice(0, 8)}@test.local`,
        phone: `999${Math.floor(1000000 + Math.random() * 8999999)}`,
        isActive: true,
      },
    });

    const codeA = String(Math.floor(100000000 + Math.random() * 899999999));
    const codeB = String(Math.floor(100000000 + Math.random() * 899999999));

    bizA = await prisma.business.create({
      data: {
        id: uuidv7(),
        businessCode: codeA,
        name: 'Sunrise Grand Hotel',
        slug: `sunrise-hotel-${codeA}`,
        status: 'ACTIVE',
      },
      select: { id: true, businessCode: true, name: true },
    });

    bizB = await prisma.business.create({
      data: {
        id: uuidv7(),
        businessCode: codeB,
        name: 'Beanery Cafe',
        slug: `beanery-cafe-${codeB}`,
        status: 'ACTIVE',
      },
      select: { id: true, businessCode: true, name: true },
    });
  });

  afterAll(async () => {
    await prisma.cartFunnelEvent.deleteMany({ where: { customerId } });
    await prisma.cartFunnelItem.deleteMany({ where: { customerId } });
    await prisma.mobileActivityEvent.deleteMany({ where: { customerId } });
    await prisma.business.deleteMany({ where: { id: { in: [bizA.id, bizB.id] } } });
    await prisma.user.deleteMany({ where: { id: customerId } });
    await prisma.$disconnect();
  });

  it('tracks multi-screen durations, deduplicates offline retries, and scopes business filter', async () => {
    const t0 = new Date(Date.now() - 120_000).toISOString();
    const t1 = new Date(Date.now() - 90_000).toISOString();
    const t2 = new Date(Date.now() - 30_000).toISOString();

    const batch = [
      {
        eventId: `scr-1-${customerId}`,
        clientSessionId: 'sess-1',
        screenName: 'Tab:home',
        visitCount: 1,
        activeDurationMs: 30_000,
        startedAt: t0,
        endedAt: t1,
        stopReason: 'SCREEN_CHANGE',
      },
      {
        eventId: `scr-2-${customerId}`,
        clientSessionId: 'sess-1',
        screenName: 'HotelBookingSuite',
        businessCode: bizA.businessCode,
        visitCount: 2,
        activeDurationMs: 60_000,
        startedAt: t1,
        endedAt: t2,
        stopReason: 'BACKGROUND',
      },
    ];

    const first = await activity.recordScreenEvents(customerId, batch);
    expect(first.accepted).toBe(2);
    expect(first.deduplicated).toBe(0);

    // Retry / offline replay must NOT double-count time or visits
    const replay = await activity.recordScreenEvents(customerId, batch);
    expect(replay.accepted).toBe(0);
    expect(replay.deduplicated).toBe(2);

    const allUsage = await activity.getMobileUsageReport({ customer: 'Activity Test Customer' });
    expect(allUsage.data).toHaveLength(1);
    expect(allUsage.data[0]!.totalActiveDurationMs).toBe(90_000);
    expect(allUsage.data[0]!.totalVisits).toBe(3);
    expect(allUsage.data[0]!.screens.map((s) => s.screenName)).toEqual(['HotelBookingSuite', 'Tab:home']);

    // Business filter must include only activity attributable to bizA
    const bizUsage = await activity.getMobileUsageReport({
      customer: 'Activity Test Customer',
      businessId: bizA.businessCode,
    });
    expect(bizUsage.data).toHaveLength(1);
    expect(bizUsage.data[0]!.totalActiveDurationMs).toBe(60_000);
    expect(bizUsage.data[0]!.totalVisits).toBe(2);
  });

  it('evaluates 24-hour hotel abandonment, preserves pending payments, and tracks removals', async () => {
    const oldTime = new Date(Date.now() - 25 * 60 * 60 * 1000).toISOString();
    const recentTime = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();

    await activity.recordCartFunnelEvents(customerId, [
      {
        dedupKey: `hotel-abandoned-add-${customerId}`,
        cartKey: `hotel:${bizA.id}`,
        cartItemKey: `hotel-abandoned-${customerId}`,
        businessCode: bizA.businessCode,
        itemType: CartFunnelItemType.HOTEL,
        itemId: 'room-deluxe',
        itemName: 'Deluxe Ocean Suite',
        amountPaise: 850000,
        stage: CartFunnelStatus.CHECKOUT_STARTED,
        eventType: 'CHECKOUT_STARTED',
        occurredAt: oldTime,
      },
      {
        dedupKey: `hotel-pending-add-${customerId}`,
        cartKey: `hotel:${bizA.id}`,
        cartItemKey: `hotel-pending-${customerId}`,
        businessCode: bizA.businessCode,
        itemType: CartFunnelItemType.HOTEL,
        itemId: 'room-exec',
        itemName: 'Executive King',
        amountPaise: 620000,
        stage: CartFunnelStatus.PENDING,
        eventType: 'ORDER_SUBMITTED',
        orderOrBookingId: 'bk-pending-1',
        occurredAt: oldTime,
      },
      {
        dedupKey: `cafe-removed-add-${customerId}`,
        cartKey: `cafe:${bizB.id}`,
        cartItemKey: `cafe-removed-${customerId}`,
        businessCode: bizB.businessCode,
        itemType: CartFunnelItemType.CAFE,
        itemId: 'item-latte',
        itemName: 'Iced Latte',
        stage: CartFunnelStatus.IN_CART,
        eventType: 'CART_ADD',
        occurredAt: recentTime,
      },
      {
        dedupKey: `cafe-removed-del-${customerId}`,
        cartKey: `cafe:${bizB.id}`,
        cartItemKey: `cafe-removed-${customerId}`,
        businessCode: bizB.businessCode,
        itemType: CartFunnelItemType.CAFE,
        itemId: 'item-latte',
        itemName: 'Iced Latte',
        stage: CartFunnelStatus.REMOVED,
        eventType: 'CART_REMOVE',
        occurredAt: new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString(),
      },
    ]);

    const abandoned = await activity.getCartCheckoutReport({
      businessId: bizA.businessCode,
      status: 'ABANDONED',
    });
    expect(abandoned.data.some((r) => r.itemName === 'Deluxe Ocean Suite' && r.status === 'ABANDONED')).toBe(true);
    expect(abandoned.data.some((r) => r.itemName === 'Executive King')).toBe(false);

    const pending = await activity.getCartCheckoutReport({
      businessId: bizA.businessCode,
      status: 'PENDING',
    });
    expect(pending.data.some((r) => r.itemName === 'Executive King' && r.status === 'PENDING')).toBe(true);

    const removed = await activity.getCartCheckoutReport({
      businessId: bizB.businessCode,
      status: 'REMOVED',
    });
    expect(removed.data.some((r) => r.itemName === 'Iced Latte' && r.status === 'REMOVED')).toBe(true);
  });

  it('tracks failure -> retry -> COMPLETED while preserving failure history and mixed multi-business isolation', async () => {
    const cartKey = `mixed-${customerId}`;
    const serviceKey = `svc-spa-${customerId}`;
    const hotelKey = `hotel-stay-${customerId}`;

    // Mixed cart: Service at bizB + Hotel at bizA
    await activity.recordCartFunnelEvents(customerId, [
      {
        dedupKey: `mix-1-${customerId}`,
        cartKey,
        cartItemKey: serviceKey,
        businessCode: bizB.businessCode,
        itemType: CartFunnelItemType.SERVICE,
        itemId: 'srv-1',
        itemName: 'Deep Tissue Spa',
        stage: CartFunnelStatus.IN_CART,
        eventType: 'CART_ADD',
        metadata: { accessToken: 'secret-jwt', note: 'Evening slot' },
      },
      {
        dedupKey: `mix-2-${customerId}`,
        cartKey,
        cartItemKey: hotelKey,
        businessCode: bizA.businessCode,
        itemType: CartFunnelItemType.HOTEL,
        itemId: 'room-1',
        itemName: 'Garden Villa',
        stage: CartFunnelStatus.IN_CART,
        eventType: 'CART_ADD',
      },
      {
        dedupKey: `mix-fail-${customerId}`,
        cartKey,
        cartItemKey: serviceKey,
        businessCode: bizB.businessCode,
        itemType: CartFunnelItemType.SERVICE,
        itemId: 'srv-1',
        itemName: 'Deep Tissue Spa',
        stage: CartFunnelStatus.FAILED,
        eventType: 'PAYMENT_FAILED',
        reasonCode: 'PAYMENT_DECLINED',
        reasonLabel: 'Payment declined',
      },
    ]);

    // Duplicate failure event must deduplicate cleanly
    const dupFail = await activity.recordCartFunnelEvents(customerId, [
      {
        dedupKey: `mix-fail-${customerId}`,
        cartKey,
        cartItemKey: serviceKey,
        businessCode: bizB.businessCode,
        itemType: CartFunnelItemType.SERVICE,
        itemId: 'srv-1',
        itemName: 'Deep Tissue Spa',
        stage: CartFunnelStatus.FAILED,
        eventType: 'PAYMENT_FAILED',
        reasonCode: 'PAYMENT_DECLINED',
        reasonLabel: 'Payment declined',
      },
    ]);
    expect(dupFail.deduplicated).toBe(1);

    // Retry succeeds for serviceKey ONLY; hotelKey in mixed cart remains IN_CART
    await activity.recordCartFunnelEvents(customerId, [
      {
        dedupKey: `mix-win-${customerId}`,
        cartKey,
        cartItemKey: serviceKey,
        businessCode: bizB.businessCode,
        itemType: CartFunnelItemType.SERVICE,
        itemId: 'srv-1',
        itemName: 'Deep Tissue Spa',
        stage: CartFunnelStatus.COMPLETED,
        eventType: 'ORDER_COMPLETED',
        orderOrBookingId: 'srv-bk-99',
      },
    ]);

    const svcItem = await prisma.cartFunnelItem.findUniqueOrThrow({
      where: { customerId_cartItemKey: { customerId, cartItemKey: serviceKey } },
    });
    const detail = await activity.getCartFunnelItemDetail(svcItem.id);
    expect(detail.status).toBe('COMPLETED');
    expect(detail.timeline).toHaveLength(3);
    expect(detail.timeline.map((e) => e.stage)).toEqual(['IN_CART', 'FAILED', 'COMPLETED']);
    expect(detail.timeline[1]!.reasonLabel).toBe('Payment declined');
    // Sensitive key stripped
    expect((detail.timeline[0]!.metadata as Record<string, unknown>)?.accessToken).toBeUndefined();
    expect((detail.timeline[0]!.metadata as Record<string, unknown>)?.note).toBe('Evening slot');

    // Mixed cart hotel item must NOT be marked COMPLETED
    const hotelItem = await prisma.cartFunnelItem.findUniqueOrThrow({
      where: { customerId_cartItemKey: { customerId, cartItemKey: hotelKey } },
    });
    expect(hotelItem.status).toBe('IN_CART');

    // Missing failure reason defaults to "Reason unavailable"
    expect(activity.normalizeFailureReason(null, null)).toEqual({
      code: null,
      label: 'Reason unavailable',
    });
  });

  it('enforces SuperAdminGuard for unauthorized callers', () => {
    const guard = new SuperAdminGuard();
    const unauthCtx = {
      switchToHttp: () => ({ getRequest: () => ({}) }),
    } as never;
    expect(() => guard.canActivate(unauthCtx)).toThrow(DomainException);

    const customerCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ context: { principal: { userId: customerId, platformRole: 'NONE' } } }),
      }),
    } as never;
    expect(() => guard.canActivate(customerCtx)).toThrow(DomainException);

    const adminCtx = {
      switchToHttp: () => ({
        getRequest: () => ({ context: { principal: { userId: 'sa-1', platformRole: 'SUPER_ADMIN' } } }),
      }),
    } as never;
    expect(guard.canActivate(adminCtx)).toBe(true);
  });
});
