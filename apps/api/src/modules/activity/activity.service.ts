import { randomUUID } from 'node:crypto';
import { BadRequestException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { CartFunnelItemType, CartFunnelStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import { PrivacyService } from '../privacy/privacy.service';

export interface ScreenActivityInput {
  eventId: string;
  clientSessionId: string;
  screenName: string;
  routePath?: string;
  businessId?: string;
  businessCode?: string;
  visitCount?: number;
  activeDurationMs: number;
  startedAt: string;
  endedAt: string;
  stopReason?: string;
  platform?: string;
  appVersion?: string;
}

export interface CartFunnelEventInput {
  dedupKey: string;
  cartKey?: string;
  cartItemKey: string;
  businessId?: string;
  businessCode?: string;
  itemType?: CartFunnelItemType | string;
  itemId?: string;
  itemName: string;
  quantity?: number;
  amountPaise?: number;
  currency?: string;
  checkoutAttemptId?: string;
  orderOrBookingId?: string;
  stage: CartFunnelStatus | string;
  eventType: string;
  reasonCode?: string;
  reasonLabel?: string;
  source?: string;
  metadata?: Record<string, unknown>;
  occurredAt?: string;
}

export interface MobileUsageQuery {
  customer?: string | undefined;
  businessId?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

export interface CartCheckoutQuery {
  customer?: string | undefined;
  businessId?: string | undefined;
  itemType?: string | undefined;
  status?: string | undefined;
  from?: string | undefined;
  to?: string | undefined;
  abandonHours?: number | undefined;
  page?: number | undefined;
  limit?: number | undefined;
}

const SENSITIVE_KEY_RE =
  /token|secret|password|passcode|authorization|cookie|cvv|card|pan|pin|otp|signature|credential|razorpay_key/i;

const SAFE_ERROR_LABELS: Record<string, string> = {
  ROOM_UNAVAILABLE: 'Room unavailable',
  SOLD_OUT: 'Room unavailable',
  INVENTORY_UNAVAILABLE: 'Room unavailable',
  PAYMENT_DECLINED: 'Payment declined',
  PAYMENT_FAILED: 'Payment declined',
  PAYMENT_SIGNATURE_INVALID: 'Payment verification failed',
  PAYMENT_EXPIRED: 'Payment window expired',
  QUOTE_INVALID: 'Quote expired',
  PRICE_CHANGED: 'Price or availability changed',
  CHECKOUT_ERROR: 'Checkout error',
  NETWORK_ERROR: 'Network error',
};

const VALID_STAGES = new Set<string>(Object.values(CartFunnelStatus));
const VALID_ITEM_TYPES = new Set<string>(Object.values(CartFunnelItemType));

@Injectable()
export class ActivityService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly privacy?: PrivacyService,
  ) { }

  getAbandonWindowMs(overrideHours?: number): number {
    const envHours = Number(process.env.CART_ABANDON_HOURS ?? 24);
    const hours =
      overrideHours !== undefined && Number.isFinite(overrideHours) && overrideHours > 0
        ? overrideHours
        : Number.isFinite(envHours) && envHours > 0
          ? envHours
          : 24;
    return Math.round(hours * 60 * 60 * 1000);
  }

  computeEffectiveStatus(
    item: { status: CartFunnelStatus; lastActivityAt: Date },
    now: Date,
    abandonWindowMs: number,
  ): CartFunnelStatus {
    if (
      (item.status === CartFunnelStatus.IN_CART || item.status === CartFunnelStatus.CHECKOUT_STARTED) &&
      now.getTime() - item.lastActivityAt.getTime() >= abandonWindowMs
    ) {
      return CartFunnelStatus.ABANDONED;
    }
    return item.status;
  }

  sanitizeMetadata(raw?: Record<string, unknown> | null): Prisma.InputJsonValue | undefined {
    if (!raw || typeof raw !== 'object') return undefined;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(raw)) {
      if (SENSITIVE_KEY_RE.test(k)) continue;
      if (v === undefined) continue;
      if (typeof v === 'string') {
        out[k] = v.slice(0, 240);
      } else if (typeof v === 'number' || typeof v === 'boolean' || v === null) {
        out[k] = v;
      } else if (Array.isArray(v)) {
        out[k] = v.slice(0, 20).map((entry) => (typeof entry === 'string' ? entry.slice(0, 120) : entry));
      }
    }
    return Object.keys(out).length ? (out as Prisma.InputJsonValue) : undefined;
  }

  normalizeFailureReason(
    reasonCode?: string | null,
    reasonLabel?: string | null,
  ): { code: string | null; label: string } {
    const cleanCode = reasonCode ? String(reasonCode).trim().slice(0, 80).toUpperCase() : null;
    const rawLabel = reasonLabel ? String(reasonLabel).trim().slice(0, 240) : '';
    if (rawLabel) {
      return { code: cleanCode, label: rawLabel };
    }
    if (cleanCode && SAFE_ERROR_LABELS[cleanCode]) {
      return { code: cleanCode, label: SAFE_ERROR_LABELS[cleanCode] };
    }
    if (cleanCode) {
      return { code: cleanCode, label: 'Checkout error' };
    }
    return { code: null, label: 'Reason unavailable' };
  }

  private async resolveBusinessRefs(
    inputs: Array<{ businessId?: string; businessCode?: string }>,
  ): Promise<{ byId: Map<string, { id: string; businessCode: string }>; byCode: Map<string, { id: string; businessCode: string }> }> {
    const ids = new Set<string>();
    const codes = new Set<string>();
    const uuidRe = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const codeRe = /^\d{9}$/;

    for (const item of inputs) {
      if (item.businessId && uuidRe.test(item.businessId.trim())) {
        ids.add(item.businessId.trim());
      } else if (item.businessId && codeRe.test(item.businessId.trim())) {
        codes.add(item.businessId.trim());
      }
      if (item.businessCode && codeRe.test(item.businessCode.trim())) {
        codes.add(item.businessCode.trim());
      }
    }

    const byId = new Map<string, { id: string; businessCode: string }>();
    const byCode = new Map<string, { id: string; businessCode: string }>();
    if (!ids.size && !codes.size) return { byId, byCode };

    const businesses = await this.prisma.business.findMany({
      where: {
        OR: [
          ...(ids.size ? [{ id: { in: [...ids] } }] : []),
          ...(codes.size ? [{ businessCode: { in: [...codes] } }] : []),
        ],
      },
      select: { id: true, businessCode: true },
    });

    for (const b of businesses) {
      byId.set(b.id, b);
      byCode.set(b.businessCode, b);
    }
    return { byId, byCode };
  }

  async recordScreenEvents(customerId: string, events: ScreenActivityInput[]) {
    if (!Array.isArray(events) || events.length === 0) {
      return { accepted: 0, deduplicated: 0 };
    }
    if (events.length > 200) {
      throw new BadRequestException('Batch size cannot exceed 200 screen events');
    }
    if (this.privacy) {
      const allowed = await this.privacy.hasConsent(customerId, 'screen_time_analytics');
      if (!allowed) {
        return { accepted: 0, deduplicated: 0, skippedReason: 'CONSENT_REQUIRED' };
      }
    }

    const refs = await this.resolveBusinessRefs(events);
    const rows: Prisma.MobileActivityEventCreateManyInput[] = [];

    for (const ev of events) {
      const eventId = String(ev.eventId ?? '').trim().slice(0, 128);
      const clientSessionId = String(ev.clientSessionId ?? '').trim().slice(0, 128);
      const screenName = String(ev.screenName ?? '').trim().slice(0, 160);
      if (!eventId || !clientSessionId || !screenName) continue;

      const startedAt = new Date(ev.startedAt);
      const endedAt = new Date(ev.endedAt);
      if (Number.isNaN(startedAt.getTime()) || Number.isNaN(endedAt.getTime())) continue;

      const rawDuration = Math.round(Number(ev.activeDurationMs ?? 0));
      const activeDurationMs = Math.max(0, Math.min(rawDuration, 3_600_000));
      const rawVisits = Math.round(Number(ev.visitCount ?? 1));
      const visitCount = Math.max(0, Math.min(rawVisits, 1000));

      const biz =
        (ev.businessId && refs.byId.get(ev.businessId.trim())) ||
        (ev.businessId && refs.byCode.get(ev.businessId.trim())) ||
        (ev.businessCode && refs.byCode.get(ev.businessCode.trim())) ||
        undefined;

      rows.push({
        id: randomUUID(),
        customerId,
        eventId,
        clientSessionId,
        screenName,
        routePath: ev.routePath ? String(ev.routePath).trim().slice(0, 255) : null,
        businessId: biz?.id ?? null,
        businessCode: biz?.businessCode ?? (ev.businessCode && /^\d{9}$/.test(ev.businessCode) ? ev.businessCode : null),
        visitCount,
        activeDurationMs,
        startedAt,
        endedAt,
        stopReason: ev.stopReason ? String(ev.stopReason).trim().slice(0, 48) : null,
        platform: ev.platform ? String(ev.platform).trim().slice(0, 32) : null,
        appVersion: ev.appVersion ? String(ev.appVersion).trim().slice(0, 40) : null,
      });
    }

    if (!rows.length) {
      return { accepted: 0, deduplicated: events.length };
    }

    const result = await this.prisma.mobileActivityEvent.createMany({
      data: rows,
      skipDuplicates: true,
    });

    return {
      accepted: result.count,
      deduplicated: rows.length - result.count,
    };
  }

  async recordCartFunnelEvents(customerId: string, events: CartFunnelEventInput[]) {
    if (!Array.isArray(events) || events.length === 0) {
      return { accepted: 0, deduplicated: 0 };
    }
    if (events.length > 100) {
      throw new BadRequestException('Batch size cannot exceed 100 funnel events');
    }
    if (this.privacy) {
      const allowed = await this.privacy.hasConsent(customerId, 'cart_funnel_analytics');
      if (!allowed) {
        return { accepted: 0, deduplicated: 0, skippedReason: 'CONSENT_REQUIRED' };
      }
    }

    const refs = await this.resolveBusinessRefs(events);
    let accepted = 0;
    let deduplicated = 0;

    for (const ev of events) {
      const dedupKey = String(ev.dedupKey ?? '').trim().slice(0, 200);
      const cartItemKey = String(ev.cartItemKey ?? '').trim().slice(0, 200);
      const itemName = String(ev.itemName ?? '').trim().slice(0, 240);
      if (!dedupKey || !cartItemKey || !itemName) {
        deduplicated += 1;
        continue;
      }

      const stageStr = String(ev.stage ?? 'IN_CART').toUpperCase();
      const stage = VALID_STAGES.has(stageStr) ? (stageStr as CartFunnelStatus) : CartFunnelStatus.IN_CART;
      const itemTypeStr = String(ev.itemType ?? 'OTHER').toUpperCase();
      const itemType = VALID_ITEM_TYPES.has(itemTypeStr)
        ? (itemTypeStr as CartFunnelItemType)
        : CartFunnelItemType.OTHER;

      const occurredAt = ev.occurredAt ? new Date(ev.occurredAt) : new Date();
      const safeOccurredAt = Number.isNaN(occurredAt.getTime()) ? new Date() : occurredAt;

      const biz =
        (ev.businessId && refs.byId.get(ev.businessId.trim())) ||
        (ev.businessId && refs.byCode.get(ev.businessId.trim())) ||
        (ev.businessCode && refs.byCode.get(ev.businessCode.trim())) ||
        undefined;

      const result = await this.applyFunnelEvent({
        customerId,
        dedupKey,
        cartKey: String(ev.cartKey ?? cartItemKey).trim().slice(0, 160),
        cartItemKey,
        businessId: biz?.id ?? null,
        businessCode: biz?.businessCode ?? (ev.businessCode && /^\d{9}$/.test(ev.businessCode) ? ev.businessCode : null),
        itemType,
        itemId: ev.itemId ? String(ev.itemId).trim().slice(0, 160) : null,
        itemName,
        quantity: Math.max(1, Math.min(Math.round(Number(ev.quantity ?? 1)), 999)),
        amountPaise:
          ev.amountPaise !== undefined && ev.amountPaise !== null && Number.isFinite(Number(ev.amountPaise))
            ? Math.max(0, Math.round(Number(ev.amountPaise)))
            : null,
        currency: ev.currency ? String(ev.currency).trim().slice(0, 3).toUpperCase() : 'INR',
        checkoutAttemptId: ev.checkoutAttemptId ? String(ev.checkoutAttemptId).trim().slice(0, 160) : null,
        orderOrBookingId: ev.orderOrBookingId ? String(ev.orderOrBookingId).trim().slice(0, 160) : null,
        stage,
        eventType: String(ev.eventType ?? stage).trim().slice(0, 64),
        reasonCode: ev.reasonCode ?? null,
        reasonLabel: ev.reasonLabel ?? null,
        source: String(ev.source ?? 'MOBILE').trim().slice(0, 32).toUpperCase(),
        metadata: this.sanitizeMetadata(ev.metadata),
        occurredAt: safeOccurredAt,
      });

      if (result.created) accepted += 1;
      else deduplicated += 1;
    }

    return { accepted, deduplicated };
  }

  async recordServerFunnelTransition(input: {
    customerId: string;
    dedupKey: string;
    cartKey: string;
    cartItemKey: string;
    businessId?: string | null;
    itemType: CartFunnelItemType;
    itemId?: string | null;
    itemName: string;
    quantity?: number;
    amountPaise?: number | null;
    checkoutAttemptId?: string | null;
    orderOrBookingId?: string | null;
    stage: CartFunnelStatus;
    eventType: string;
    reasonCode?: string | null;
    reasonLabel?: string | null;
    source?: string;
    metadata?: Record<string, unknown>;
    occurredAt?: Date;
  }) {
    if (!input.customerId) return;
    let businessCode: string | null = null;
    if (input.businessId) {
      const b = await this.prisma.business.findUnique({
        where: { id: input.businessId },
        select: { businessCode: true },
      });
      businessCode = b?.businessCode ?? null;
    }
    await this.applyFunnelEvent({
      customerId: input.customerId,
      dedupKey: input.dedupKey,
      cartKey: input.cartKey,
      cartItemKey: input.cartItemKey,
      businessId: input.businessId ?? null,
      businessCode,
      itemType: input.itemType,
      itemId: input.itemId ?? null,
      itemName: input.itemName.slice(0, 240),
      quantity: Math.max(1, input.quantity ?? 1),
      amountPaise: input.amountPaise ?? null,
      currency: 'INR',
      checkoutAttemptId: input.checkoutAttemptId ?? null,
      orderOrBookingId: input.orderOrBookingId ?? null,
      stage: input.stage,
      eventType: input.eventType,
      reasonCode: input.reasonCode ?? null,
      reasonLabel: input.reasonLabel ?? null,
      source: input.source ?? 'BACKEND',
      metadata: this.sanitizeMetadata(input.metadata),
      occurredAt: input.occurredAt ?? new Date(),
    });
  }

  async reconcileOrderOrBookingFunnel(input: {
    customerId: string;
    businessId: string;
    orderOrBookingId: string;
    itemType: CartFunnelItemType;
    fallbackItemName: string;
    amountPaise?: number | null;
    stage: CartFunnelStatus;
    eventType: string;
    dedupKey: string;
    reasonCode?: string | null;
    reasonLabel?: string | null;
    source?: string;
  }) {
    const existing = await this.prisma.cartFunnelItem.findFirst({
      where: {
        customerId: input.customerId,
        orderOrBookingId: input.orderOrBookingId,
      },
      orderBy: { lastActivityAt: 'desc' },
    });

    await this.recordServerFunnelTransition({
      customerId: input.customerId,
      dedupKey: input.dedupKey,
      cartKey: existing?.cartKey ?? input.orderOrBookingId,
      cartItemKey: existing?.cartItemKey ?? `${input.itemType.toLowerCase()}:${input.orderOrBookingId}`,
      businessId: input.businessId,
      itemType: existing?.itemType ?? input.itemType,
      itemId: existing?.itemId ?? input.orderOrBookingId,
      itemName: existing?.itemName ?? input.fallbackItemName,
      quantity: existing?.quantity ?? 1,
      amountPaise: existing?.amountPaise ?? input.amountPaise ?? null,
      checkoutAttemptId: existing?.checkoutAttemptId ?? null,
      orderOrBookingId: input.orderOrBookingId,
      stage: input.stage,
      eventType: input.eventType,
      reasonCode: input.reasonCode ?? null,
      reasonLabel: input.reasonLabel ?? null,
      source: input.source ?? 'WEBHOOK',
    });
  }

  private async applyFunnelEvent(input: {
    customerId: string;
    dedupKey: string;
    cartKey: string;
    cartItemKey: string;
    businessId: string | null;
    businessCode: string | null;
    itemType: CartFunnelItemType;
    itemId: string | null;
    itemName: string;
    quantity: number;
    amountPaise: number | null;
    currency: string;
    checkoutAttemptId: string | null;
    orderOrBookingId: string | null;
    stage: CartFunnelStatus;
    eventType: string;
    reasonCode: string | null;
    reasonLabel: string | null;
    source: string;
    metadata?: Prisma.InputJsonValue | undefined;
    occurredAt: Date;
  }): Promise<{ created: boolean; funnelItemId: string }> {
    return this.prisma.$transaction(async (tx) => {
      const existingEvent = await tx.cartFunnelEvent.findUnique({
        where: { customerId_dedupKey: { customerId: input.customerId, dedupKey: input.dedupKey } },
        select: { id: true, funnelItemId: true },
      });
      if (existingEvent) {
        return { created: false, funnelItemId: existingEvent.funnelItemId };
      }

      const existingItem = await tx.cartFunnelItem.findUnique({
        where: { customerId_cartItemKey: { customerId: input.customerId, cartItemKey: input.cartItemKey } },
      });

      const failure =
        input.stage === CartFunnelStatus.FAILED
          ? this.normalizeFailureReason(input.reasonCode, input.reasonLabel)
          : null;

      let funnelItemId: string;
      if (!existingItem) {
        funnelItemId = randomUUID();
        await tx.cartFunnelItem.create({
          data: {
            id: funnelItemId,
            customerId: input.customerId,
            businessId: input.businessId,
            businessCode: input.businessCode,
            cartKey: input.cartKey,
            cartItemKey: input.cartItemKey,
            itemType: input.itemType,
            itemId: input.itemId,
            itemName: input.itemName,
            quantity: input.quantity,
            amountPaise: input.amountPaise,
            currency: input.currency,
            checkoutAttemptId: input.checkoutAttemptId,
            orderOrBookingId: input.orderOrBookingId,
            status: input.stage,
            latestFailureCode: failure?.code ?? null,
            latestFailureReason: failure?.label ?? null,
            latestFailureAt: failure ? input.occurredAt : null,
            addedAt: input.occurredAt,
            lastActivityAt: input.occurredAt,
            checkoutStartedAt: input.stage === CartFunnelStatus.CHECKOUT_STARTED ? input.occurredAt : null,
            pendingAt: input.stage === CartFunnelStatus.PENDING ? input.occurredAt : null,
            completedAt: input.stage === CartFunnelStatus.COMPLETED ? input.occurredAt : null,
            removedAt: input.stage === CartFunnelStatus.REMOVED ? input.occurredAt : null,
          },
        });
      } else {
        funnelItemId = existingItem.id;
        // Never downgrade a COMPLETED item back to an earlier stage.
        const nextStatus =
          existingItem.status === CartFunnelStatus.COMPLETED ? CartFunnelStatus.COMPLETED : input.stage;

        const updateData: Prisma.CartFunnelItemUpdateInput = {
          status: nextStatus,
          quantity: input.quantity,
          ...(input.amountPaise !== null ? { amountPaise: input.amountPaise } : {}),
          ...(input.businessId && !existingItem.businessId
            ? { business: { connect: { id: input.businessId } } }
            : {}),
          ...(input.businessCode && !existingItem.businessCode ? { businessCode: input.businessCode } : {}),
          ...(input.checkoutAttemptId ? { checkoutAttemptId: input.checkoutAttemptId } : {}),
          ...(input.orderOrBookingId ? { orderOrBookingId: input.orderOrBookingId } : {}),
          ...(input.occurredAt > existingItem.lastActivityAt ? { lastActivityAt: input.occurredAt } : {}),
          ...(input.stage === CartFunnelStatus.CHECKOUT_STARTED && !existingItem.checkoutStartedAt
            ? { checkoutStartedAt: input.occurredAt }
            : {}),
          ...(input.stage === CartFunnelStatus.PENDING ? { pendingAt: input.occurredAt } : {}),
          ...(input.stage === CartFunnelStatus.COMPLETED ? { completedAt: input.occurredAt } : {}),
          ...(input.stage === CartFunnelStatus.REMOVED ? { removedAt: input.occurredAt } : {}),
          ...(failure
            ? {
              latestFailureCode: failure.code,
              latestFailureReason: failure.label,
              latestFailureAt: input.occurredAt,
            }
            : {}),
        };

        await tx.cartFunnelItem.update({
          where: { id: existingItem.id },
          data: updateData,
        });
      }

      await tx.cartFunnelEvent.create({
        data: {
          id: randomUUID(),
          funnelItemId,
          customerId: input.customerId,
          businessId: input.businessId ?? existingItem?.businessId ?? null,
          businessCode: input.businessCode ?? existingItem?.businessCode ?? null,
          dedupKey: input.dedupKey,
          stage: input.stage,
          eventType: input.eventType,
          reasonCode: failure?.code ?? (input.reasonCode ? input.reasonCode.slice(0, 80) : null),
          reasonLabel: failure?.label ?? (input.reasonLabel ? input.reasonLabel.slice(0, 240) : null),
          checkoutAttemptId: input.checkoutAttemptId,
          orderOrBookingId: input.orderOrBookingId,
          source: input.source,
          ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
          occurredAt: input.occurredAt,
        },
      });

      return { created: true, funnelItemId };
    });
  }

  async getMobileUsageReport(query: MobileUsageQuery) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const where: Prisma.MobileActivityEventWhereInput = {};

    if (query.from || query.to) {
      where.startedAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    if (query.businessId?.trim()) {
      const code = query.businessId.trim();
      if (/^\d{9}$/.test(code)) {
        where.businessCode = code;
      } else if (/^[0-9a-f-]{36}$/i.test(code)) {
        where.businessId = code;
      } else {
        return { data: [], meta: { total: 0, page, limit, totalPages: 0 } };
      }
    }

    if (query.customer?.trim()) {
      const term = query.customer.trim();
      where.customer = {
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { phone: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
        ],
      };
    }

    const events = await this.prisma.mobileActivityEvent.findMany({
      where,
      select: {
        customerId: true,
        screenName: true,
        visitCount: true,
        activeDurationMs: true,
        endedAt: true,
        customer: {
          select: { id: true, name: true, phone: true, email: true },
        },
      },
      orderBy: { endedAt: 'desc' },
      take: 10_000,
    });

    const customerMap = new Map<
      string,
      {
        customerId: string;
        customerName: string;
        customerPhone: string | null;
        customerEmail: string | null;
        totalActiveDurationMs: number;
        totalVisits: number;
        lastActivityAt: Date;
        screens: Map<string, { screenName: string; activeDurationMs: number; visits: number; lastVisitedAt: Date }>;
      }
    >();

    for (const ev of events) {
      let entry = customerMap.get(ev.customerId);
      if (!entry) {
        entry = {
          customerId: ev.customerId,
          customerName: ev.customer.name,
          customerPhone: ev.customer.phone,
          customerEmail: ev.customer.email,
          totalActiveDurationMs: 0,
          totalVisits: 0,
          lastActivityAt: ev.endedAt,
          screens: new Map(),
        };
        customerMap.set(ev.customerId, entry);
      }

      entry.totalActiveDurationMs += ev.activeDurationMs;
      entry.totalVisits += ev.visitCount;
      if (ev.endedAt > entry.lastActivityAt) {
        entry.lastActivityAt = ev.endedAt;
      }

      const prevScreen = entry.screens.get(ev.screenName);
      if (!prevScreen) {
        entry.screens.set(ev.screenName, {
          screenName: ev.screenName,
          activeDurationMs: ev.activeDurationMs,
          visits: ev.visitCount,
          lastVisitedAt: ev.endedAt,
        });
      } else {
        prevScreen.activeDurationMs += ev.activeDurationMs;
        prevScreen.visits += ev.visitCount;
        if (ev.endedAt > prevScreen.lastVisitedAt) {
          prevScreen.lastVisitedAt = ev.endedAt;
        }
      }
    }

    const allRows = [...customerMap.values()]
      .sort((a, b) => b.lastActivityAt.getTime() - a.lastActivityAt.getTime())
      .map((entry) => ({
        customerId: entry.customerId,
        customerName: entry.customerName,
        customerPhone: entry.customerPhone,
        customerEmail: entry.customerEmail,
        totalActiveDurationMs: entry.totalActiveDurationMs,
        totalVisits: entry.totalVisits,
        lastActivityAt: entry.lastActivityAt.toISOString(),
        screens: [...entry.screens.values()]
          .sort((a, b) => b.activeDurationMs - a.activeDurationMs)
          .map((s) => ({
            screenName: s.screenName,
            activeDurationMs: s.activeDurationMs,
            visits: s.visits,
            lastVisitedAt: s.lastVisitedAt.toISOString(),
          })),
      }));

    const total = allRows.length;
    const paged = allRows.slice((page - 1) * limit, page * limit);

    return {
      data: paged,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getCartCheckoutReport(query: CartCheckoutQuery) {
    const page = Math.max(1, Number(query.page ?? 1));
    const limit = Math.min(100, Math.max(1, Number(query.limit ?? 20)));
    const abandonWindowMs = this.getAbandonWindowMs(query.abandonHours);
    const now = new Date();

    const where: Prisma.CartFunnelItemWhereInput = {};

    if (query.from || query.to) {
      where.lastActivityAt = {
        ...(query.from ? { gte: new Date(query.from) } : {}),
        ...(query.to ? { lte: new Date(query.to) } : {}),
      };
    }

    if (query.businessId?.trim()) {
      const code = query.businessId.trim();
      if (/^\d{9}$/.test(code)) {
        where.businessCode = code;
      } else {
        return { data: [], meta: { total: 0, page, limit, totalPages: 0 } };
      }
    }

    if (query.itemType?.trim()) {
      const t = query.itemType.trim().toUpperCase();
      if (VALID_ITEM_TYPES.has(t)) {
        where.itemType = t as CartFunnelItemType;
      } else {
        return { data: [], meta: { total: 0, page, limit, totalPages: 0 } };
      }
    }

    if (query.customer?.trim()) {
      const term = query.customer.trim();
      where.customer = {
        OR: [
          { name: { contains: term, mode: 'insensitive' } },
          { phone: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
        ],
      };
    }

    const requestedStatus = query.status?.trim().toUpperCase();
    if (requestedStatus && VALID_STAGES.has(requestedStatus)) {
      if (requestedStatus === CartFunnelStatus.ABANDONED) {
        const cutoff = new Date(now.getTime() - abandonWindowMs);
        where.OR = [
          { status: CartFunnelStatus.ABANDONED },
          {
            status: { in: [CartFunnelStatus.IN_CART, CartFunnelStatus.CHECKOUT_STARTED] },
            lastActivityAt: { lte: cutoff },
          },
        ];
      } else if (
        requestedStatus === CartFunnelStatus.IN_CART ||
        requestedStatus === CartFunnelStatus.CHECKOUT_STARTED
      ) {
        const cutoff = new Date(now.getTime() - abandonWindowMs);
        where.status = requestedStatus as CartFunnelStatus;
        where.lastActivityAt = {
          ...(where.lastActivityAt && typeof where.lastActivityAt === 'object' ? where.lastActivityAt : {}),
          gt: cutoff,
        };
      } else {
        where.status = requestedStatus as CartFunnelStatus;
      }
    }

    const [total, rows] = await Promise.all([
      this.prisma.cartFunnelItem.count({ where }),
      this.prisma.cartFunnelItem.findMany({
        where,
        include: {
          customer: { select: { id: true, name: true, phone: true, email: true } },
          business: { select: { id: true, businessCode: true, name: true } },
        },
        orderBy: { lastActivityAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
    ]);

    return {
      data: rows.map((item) => ({
        id: item.id,
        customerId: item.customerId,
        customerName: item.customer.name,
        customerPhone: item.customer.phone,
        customerEmail: item.customer.email,
        businessId: item.businessId,
        businessCode: item.business?.businessCode ?? item.businessCode,
        businessName: item.business?.name ?? null,
        itemType: item.itemType,
        itemId: item.itemId,
        itemName: item.itemName,
        quantity: item.quantity,
        amountPaise: item.amountPaise,
        currency: item.currency,
        orderOrBookingId: item.orderOrBookingId,
        addedAt: item.addedAt.toISOString(),
        lastActivityAt: item.lastActivityAt.toISOString(),
        status: this.computeEffectiveStatus(item, now, abandonWindowMs),
        latestFailureCode: item.latestFailureCode,
        latestFailureReason: item.latestFailureReason,
        latestFailureAt: item.latestFailureAt?.toISOString() ?? null,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getCartFunnelItemDetail(id: string, abandonHours?: number) {
    const item = await this.prisma.cartFunnelItem.findUnique({
      where: { id },
      include: {
        customer: { select: { id: true, name: true, phone: true, email: true } },
        business: { select: { id: true, businessCode: true, name: true } },
        events: {
          orderBy: { occurredAt: 'asc' },
          select: {
            id: true,
            stage: true,
            eventType: true,
            reasonCode: true,
            reasonLabel: true,
            checkoutAttemptId: true,
            orderOrBookingId: true,
            source: true,
            metadata: true,
            occurredAt: true,
          },
        },
      },
    });
    if (!item) {
      throw new NotFoundException('Cart funnel item not found');
    }

    const now = new Date();
    const abandonWindowMs = this.getAbandonWindowMs(abandonHours);

    return {
      id: item.id,
      customerId: item.customerId,
      customerName: item.customer.name,
      customerPhone: item.customer.phone,
      customerEmail: item.customer.email,
      businessId: item.businessId,
      businessCode: item.business?.businessCode ?? item.businessCode,
      businessName: item.business?.name ?? null,
      cartKey: item.cartKey,
      cartItemKey: item.cartItemKey,
      itemType: item.itemType,
      itemId: item.itemId,
      itemName: item.itemName,
      quantity: item.quantity,
      amountPaise: item.amountPaise,
      currency: item.currency,
      orderOrBookingId: item.orderOrBookingId,
      status: this.computeEffectiveStatus(item, now, abandonWindowMs),
      latestFailureCode: item.latestFailureCode,
      latestFailureReason: item.latestFailureReason,
      latestFailureAt: item.latestFailureAt?.toISOString() ?? null,
      addedAt: item.addedAt.toISOString(),
      lastActivityAt: item.lastActivityAt.toISOString(),
      checkoutStartedAt: item.checkoutStartedAt?.toISOString() ?? null,
      pendingAt: item.pendingAt?.toISOString() ?? null,
      completedAt: item.completedAt?.toISOString() ?? null,
      removedAt: item.removedAt?.toISOString() ?? null,
      timeline: item.events.map((ev) => ({
        id: ev.id,
        stage: ev.stage,
        eventType: ev.eventType,
        reasonCode: ev.reasonCode,
        reasonLabel: ev.reasonLabel,
        checkoutAttemptId: ev.checkoutAttemptId,
        orderOrBookingId: ev.orderOrBookingId,
        source: ev.source,
        metadata: ev.metadata,
        occurredAt: ev.occurredAt.toISOString(),
      })),
    };
  }
}
