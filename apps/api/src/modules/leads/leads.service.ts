import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { createHash, randomUUID } from 'node:crypto';
import { PrismaService } from '../../database/prisma.service';
import { normalizePlatformPermissions } from '../../common/auth/platform-permissions';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CreateLeadDto, LeadContactDto, LeadPermissionsDto, LeadQueryDto, LogLeadCallDto, METRICS, UpdateLeadDto, type BusinessOverviewMetric } from './leads.dto';

const assigned = { select: { id: true, name: true } } as const;
const reached = ['ANSWERED', 'CALLBACK_REQUESTED'];
const phone = (v?: string) => {
  const digits = (v ?? '').replace(/\D/g, '');
  if (digits && (digits.length < 7 || digits.length > 15)) throw new BadRequestException('Phone must contain 7 to 15 digits, including the country code');
  return digits || null;
};
const email = (v?: string) => v?.trim().toLowerCase() || null;
const person = { id: true, name: true } as const;

@Injectable()
export class LeadsService {
  constructor(private readonly db: PrismaService) { }
  async access() {
    const staff = await this.db.platformStaff.findMany({ where: { user: { deletedAt: null } }, select: { user: { select: person }, role: true, isActive: true, permissions: true }, orderBy: { user: { name: 'asc' } } });
    return { items: staff.map(s => ({ ...s, permissions: normalizePlatformPermissions(s.role, s.permissions).filter(p => p.startsWith('leads:')) })) };
  }
  async setPermissions(actor: AuthPrincipal, userId: string, dto: LeadPermissionsDto) {
    if (dto.permissions.some(p => !this.permits(actor, p))) throw new ForbiddenException('Cannot grant lead permissions beyond your own authority');
    if (dto.permissions.some(p => p !== 'leads:read') && !dto.permissions.includes('leads:read')) throw new BadRequestException('Lead viewing is required for other lead permissions');
    return this.db.$transaction(async tx => {
      const staff = await tx.platformStaff.findUnique({ where: { userId } });
      if (!staff) throw new NotFoundException('Internal staff account not found');
      if (staff.role === 'SUPER_ADMIN') throw new BadRequestException('Super administrators always retain full lead access');
      const previous = normalizePlatformPermissions(staff.role, staff.permissions);
      const permissions = [...previous.filter(p => !p.startsWith('leads:')), ...new Set(dto.permissions)];
      await tx.platformStaff.update({ where: { userId }, data: { permissions } });
      await tx.authSession.updateMany({ where: { userId, deviceId: 'heylane-master-panel', revokedAt: null }, data: { revokedAt: new Date(), revokeReason: 'LEAD_PERMISSIONS_CHANGED' } });
      await tx.auditLog.create({ data: { id: randomUUID(), actorId: actor.userId, actorRole: actor.platformStaffRole ?? actor.platformRole, sourcePanel: 'MASTER_PANEL', action: 'LEAD_PERMISSIONS_UPDATED', entityType: 'PLATFORM_STAFF', entityId: staff.id, before: { permissions: previous }, after: { permissions, reason: dto.reason }, requestId: randomUUID() } });
      return { userId, permissions };
    });
  }
  private permits(actor: AuthPrincipal, permission: string) {
    return actor.platformRole === 'SUPER_ADMIN' || actor.platformStaffRole === 'SUPER_ADMIN' || actor.platformPermissions?.includes(permission);
  }
  private range(q: LeadQueryDto): Prisma.DateTimeFilter | undefined {
    const start = q.from ? new Date(q.from) : undefined;
    const end = q.to ? new Date(q.to.length === 10 ? `${q.to}T23:59:59.999Z` : q.to) : undefined;
    if (start && end && start > end) throw new BadRequestException('Start date must be before end date');
    return start || end ? { ...(start ? { gte: start } : {}), ...(end ? { lte: end } : {}) } : undefined;
  }
  private dimensions(q: LeadQueryDto): Prisma.CrmLeadWhereInput {
    return {
      ...(q.assignedUserId ? { assignedUserId: q.assignedUserId } : {}),
      ...(q.source ? { source: q.source } : {}), ...(q.product ? { product: q.product } : {}),
      ...(q.interest ? { interest: q.interest } : {}), ...(q.stage ? { stage: q.stage } : {}),
      ...(q.search ? { OR: ['contactName', 'company', 'phone', 'email'].map(key => ({ [key]: { contains: q.search, mode: 'insensitive' } })) } : {}),
    };
  }
  private metricWhere(q: LeadQueryDto, metric: typeof METRICS[number], now: Date): Prisma.CrmLeadWhereInput {
    const range = this.range(q);
    const dates = range ? { createdAt: range } : {};
    const callDates = range ? { calledAt: range } : {};
    switch (metric) {
      case 'new': return { ...dates, stage: 'NEW' };
      case 'interested': return { ...dates, interest: 'INTERESTED' };
      case 'notInterested': return { ...dates, interest: 'NOT_INTERESTED' };
      case 'attempts': return { calls: { some: callDates } };
      case 'reached': return { calls: { some: { ...callDates, result: { in: reached } } } };
      case 'due': return { doNotContact: false, stage: { notIn: ['CONVERTED', 'CLOSED'] }, nextFollowUpAt: { ...range, lte: range?.lte && new Date(range.lte.toString()) < now ? range.lte : now } };
      case 'converted': return { stage: 'CONVERTED', convertedAt: range ?? { not: null } };
      default: return dates;
    }
  }
  async options() {
    const [staff, sources, products] = await Promise.all([
      this.db.platformStaff.findMany({ where: { isActive: true, user: { isActive: true, deletedAt: null } }, select: { user: { select: person }, role: true, permissions: true }, orderBy: { user: { name: 'asc' } } }),
      this.db.crmLead.findMany({ distinct: ['source'], select: { source: true }, orderBy: { source: 'asc' } }),
      this.db.crmLead.findMany({ distinct: ['product'], select: { product: true }, orderBy: { product: 'asc' } }),
    ]);
    return { staff: staff.filter(s => normalizePlatformPermissions(s.role, s.permissions).includes('leads:read')).map(s => s.user), sources: sources.map(s => s.source), products: products.map(p => p.product) };
  }
  async duplicates(dto: LeadContactDto) {
    const normalizedPhone = phone(dto.phone), normalizedEmail = email(dto.email);
    if (!normalizedPhone && !normalizedEmail) return { items: [] };
    return { items: await this.db.crmLead.findMany({ where: { OR: [...(normalizedPhone ? [{ phone: normalizedPhone }] : []), ...(normalizedEmail ? [{ email: normalizedEmail }] : [])] }, include: { assignedUser: assigned }, take: 10 }) };
  }
  private async assignee(id: string | null | undefined) {
    if (!id) return;
    const staff = await this.db.platformStaff.findUnique({ where: { userId: id }, include: { user: { select: { isActive: true, deletedAt: true } } } });
    if (!staff?.isActive || !staff.user.isActive || staff.user.deletedAt || !normalizePlatformPermissions(staff.role, staff.permissions).includes('leads:read')) throw new BadRequestException('Assign an active internal staff member with lead access');
  }
  private async event(tx: Prisma.TransactionClient, leadId: string, actor: AuthPrincipal, action: string, details: Prisma.InputJsonValue) {
    await tx.crmLeadEvent.create({ data: { id: randomUUID(), leadId, actorId: actor.userId, action, details } });
    await tx.auditLog.create({ data: { id: randomUUID(), actorId: actor.userId, actorRole: actor.platformStaffRole || actor.platformRole, sourcePanel: 'MASTER_PANEL', action: `LEAD_${action}`, entityType: 'CrmLead', entityId: leadId, recordId: leadId, after: details, requestId: randomUUID() } });
  }
  private duplicateError(error: unknown): never {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') throw new ConflictException('A lead with this phone or email already exists. Check matching leads.');
    throw error;
  }
  async create(actor: AuthPrincipal, dto: CreateLeadDto) {
    if (!phone(dto.phone) && !email(dto.email)) throw new BadRequestException('Provide a phone number or email');
    if (dto.assignedUserId !== undefined && !this.permits(actor, 'leads:assign')) throw new ForbiddenException('Lead assignment permission required');
    await this.assignee(dto.assignedUserId);
    try {
      return await this.db.$transaction(async tx => {
        const lead = await tx.crmLead.create({ data: { ...dto, id: randomUUID(), phone: phone(dto.phone), email: email(dto.email), createdBy: actor.userId }, include: { assignedUser: assigned } });
        await this.event(tx, lead.id, actor, 'CREATED', { contactName: lead.contactName, source: lead.source, product: lead.product, assignedUserId: lead.assignedUserId, notes: lead.notes });
        return lead;
      });
    } catch (error) { return this.duplicateError(error); }
  }
  async update(actor: AuthPrincipal, id: string, dto: UpdateLeadDto) {
    for (const key of ['contactName', 'source', 'product', 'interest', 'stage', 'doNotContact'] as const) {
      if (dto[key] === null) throw new BadRequestException(`${key} cannot be empty`);
    }
    if (dto.assignedUserId !== undefined && !this.permits(actor, 'leads:assign')) throw new ForbiddenException('Lead assignment permission required');
    await this.assignee(dto.assignedUserId);
    try {
      return await this.db.$transaction(async tx => {
        await tx.$queryRaw`SELECT id FROM crm_leads WHERE id=${id}::uuid FOR UPDATE`;
        const prior = await tx.crmLead.findUnique({ where: { id } });
        if (!prior) throw new NotFoundException('Lead not found');
        const normalizedPhone = dto.phone !== undefined ? phone(dto.phone) : prior.phone;
        const normalizedEmail = dto.email !== undefined ? email(dto.email) : prior.email;
        if (!normalizedPhone && !normalizedEmail) throw new BadRequestException('Provide a phone number or email');
        const lead = await tx.crmLead.update({
          where: { id }, data: {
            ...dto, phone: normalizedPhone, email: normalizedEmail,
            ...(dto.nextFollowUpAt !== undefined ? { nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : null } : {}),
            ...(dto.stage && dto.stage !== prior.stage ? { convertedAt: dto.stage === 'CONVERTED' ? new Date() : null } : {}),
          }, include: { assignedUser: assigned }
        });
        const before: Record<string, Prisma.InputJsonValue | null> = {}, after: Record<string, Prisma.InputJsonValue | null> = {};
        for (const key of Object.keys(dto)) {
          before[key] = JSON.parse(JSON.stringify(prior[key as keyof typeof prior] ?? null)) as Prisma.InputJsonValue;
          after[key] = JSON.parse(JSON.stringify(lead[key as keyof typeof lead] ?? null)) as Prisma.InputJsonValue;
        }
        await this.event(tx, id, actor, 'UPDATED', { before, after });
        return lead;
      });
    } catch (error) { return this.duplicateError(error); }
  }
  async call(actor: AuthPrincipal, id: string, dto: LogLeadCallDto) {
    if (new Date(dto.calledAt).getTime() > Date.now() + 60000) throw new BadRequestException('Call time cannot be in the future');
    if (dto.stage && !['CONTACTED', 'FOLLOW_UP'].includes(dto.stage) && !this.permits(actor, 'leads:edit')) throw new ForbiddenException('Lead editing permission required for this stage');
    const requestHash = createHash('sha256').update(JSON.stringify({
      actor: actor.userId,
      calledAt: new Date(dto.calledAt).toISOString(), result: dto.result, interest: dto.interest ?? null,
      notes: dto.notes ?? null, nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt).toISOString() : null,
      stage: dto.stage ?? null,
    })).digest('hex');
    return this.db.$transaction(async tx => {
      await tx.$queryRaw`SELECT id FROM crm_leads WHERE id=${id}::uuid FOR UPDATE`;
      const prior = await tx.crmLead.findUnique({ where: { id } });
      if (!prior) throw new NotFoundException('Lead not found');
      const replay = await tx.crmLeadCall.findUnique({ where: { operationId: dto.operationId } });
      if (replay) {
        if (replay.leadId !== id || replay.requestHash !== requestHash) throw new ConflictException('This call operation was already used with different details');
        return replay;
      }
      if (prior.doNotContact) throw new ForbiddenException('Do not contact: calling is disabled for this lead');
      const didReach = reached.includes(dto.result);
      const calledAt = new Date(dto.calledAt);
      const attempt = await tx.crmLeadCall.create({
        data: {
          id: randomUUID(), leadId: id, callerId: actor.userId, calledAt, result: dto.result,
          interest: didReach ? dto.interest ?? null : null, notes: dto.notes ?? null, nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : null, operationId: dto.operationId, requestHash
        }
      });
      // Backdated attempts belong in the timeline, but cannot overwrite newer results.
      if (!prior.lastCalledAt || calledAt >= prior.lastCalledAt) {
        const stage = dto.stage ?? (['CONVERTED', 'CLOSED'].includes(prior.stage) ? prior.stage : dto.nextFollowUpAt ? 'FOLLOW_UP' : didReach ? 'CONTACTED' : prior.stage);
        await tx.crmLead.update({
          where: { id }, data: {
            lastCallResult: dto.result, lastCalledAt: calledAt,
            ...(didReach && dto.interest ? { interest: dto.interest } : {}), stage,
            ...(dto.nextFollowUpAt !== undefined ? { nextFollowUpAt: dto.nextFollowUpAt ? new Date(dto.nextFollowUpAt) : null } : {}),
            ...(stage !== prior.stage ? { convertedAt: stage === 'CONVERTED' ? new Date() : null } : {}),
          }
        });
      }
      await this.event(tx, id, actor, 'CALL_LOGGED', { callId: attempt.id, result: dto.result, calledAt: calledAt.toISOString(), interest: attempt.interest, notes: attempt.notes, nextFollowUpAt: attempt.nextFollowUpAt?.toISOString() ?? null });
      return attempt;
    });
  }
  async detail(id: string, q: LeadQueryDto) {
    const lead = await this.db.crmLead.findUnique({ where: { id }, include: { assignedUser: assigned } });
    if (!lead) throw new NotFoundException('Lead not found');
    const page = q.page ?? 1, limit = q.limit ?? 20;
    const [calls, events, callCount, eventCount] = await this.db.$transaction([
      this.db.crmLeadCall.findMany({ where: { leadId: id }, include: { caller: { select: person } }, orderBy: [{ calledAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }),
      this.db.crmLeadEvent.findMany({ where: { leadId: id }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }),
      this.db.crmLeadCall.count({ where: { leadId: id } }), this.db.crmLeadEvent.count({ where: { leadId: id } }),
    ]);
    const actors = await this.db.user.findMany({ where: { id: { in: [...new Set(events.map(e => e.actorId))] } }, select: person });
    return { ...lead, calls, events: events.map(e => ({ ...e, actor: actors.find(a => a.id === e.actorId) ?? null })), callCount, eventCount, page, limit };
  }
  async list(q: LeadQueryDto, actor: AuthPrincipal) {
    const where: Prisma.CrmLeadWhereInput = {
      AND: [this.dimensions(q), this.metricWhere(q, q.metric ?? 'total', new Date()),
      ...(q.queue ? [{ doNotContact: false, stage: { notIn: ['CONVERTED', 'CLOSED'] }, OR: [{ assignedUserId: actor.userId }, { nextFollowUpAt: { lte: new Date() } }] }] : [])]
    };
    const page = q.page ?? 1, limit = q.limit ?? 20;
    const [items, total] = await this.db.$transaction([
      this.db.crmLead.findMany({ where, include: { assignedUser: assigned, _count: { select: { calls: true } } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit }),
      this.db.crmLead.count({ where }),
    ], { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
    return { items, total, page, limit };
  }
  private resolveGranularity(range?: Prisma.DateTimeFilter): 'day' | 'week' | 'month' {
    if (!range?.gte || !range?.lte) return 'month';
    const start = new Date(range.gte as Date | string).getTime();
    const end = new Date(range.lte as Date | string).getTime();
    const days = Math.max(1, Math.ceil((end - start) / 86_400_000));
    if (days <= 31) return 'day';
    if (days <= 180) return 'week';
    return 'month';
  }

  private bucketForDate(date: Date, granularity: 'day' | 'week' | 'month'): { bucket: string; label: string } {
    const d = new Date(date);
    if (granularity === 'day') {
      const bucket = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' });
      return { bucket, label };
    }
    if (granularity === 'week') {
      const utc = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
      const day = utc.getUTCDay() || 7;
      utc.setUTCDate(utc.getUTCDate() - day + 1);
      const bucket = utc.toISOString().slice(0, 10);
      const label = `Wk ${utc.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', timeZone: 'UTC' })}`;
      return { bucket, label };
    }
    const bucket = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' });
    return { bucket, label };
  }

  async overview(q: LeadQueryDto) {
    const now = new Date(), dimensions = this.dimensions(q), range = this.range(q);
    const granularity = this.resolveGranularity(range);
    return this.db.$transaction(async tx => {
      const summary: Record<string, { count: number; dateBasis: string }> = {};
      for (const metric of METRICS) {
        const where = { AND: [dimensions, this.metricWhere(q, metric, now)] };
        const count = metric === 'attempts' ? await tx.crmLeadCall.count({ where: { lead: dimensions, ...(range ? { calledAt: range } : {}) } }) : await tx.crmLead.count({ where });
        summary[metric] = { count, dateBasis: metric === 'attempts' || metric === 'reached' ? 'Call date' : metric === 'due' ? 'Follow-up due date (due by now)' : metric === 'converted' ? 'Conversion date' : 'Lead creation date; current status' };
      }

      const [leadsInPeriod, interestGroups, callsInPeriod] = await Promise.all([
        tx.crmLead.findMany({
          where: { AND: [dimensions, ...(range ? [{ createdAt: range }] : [])] },
          select: { createdAt: true },
          orderBy: { createdAt: 'asc' },
        }),
        tx.crmLead.groupBy({
          by: ['interest'],
          where: { AND: [dimensions, ...(range ? [{ createdAt: range }] : [])] },
          _count: { _all: true },
        }),
        tx.crmLeadCall.findMany({
          where: { lead: dimensions, ...(range ? { calledAt: range } : {}) },
          select: { leadId: true, calledAt: true, result: true },
          orderBy: { calledAt: 'asc' },
        }),
      ]);

      const leadBuckets = new Map<string, { bucket: string; label: string; count: number }>();
      for (const l of leadsInPeriod) {
        const b = this.bucketForDate(l.createdAt, granularity);
        const cur = leadBuckets.get(b.bucket) || { ...b, count: 0 };
        cur.count += 1;
        leadBuckets.set(b.bucket, cur);
      }

      const interestCountMap = new Map(interestGroups.map((g) => [g.interest, g._count._all]));
      const interestOrder = [
        { key: 'INTERESTED', label: 'Interested', color: '#16A34A' },
        { key: 'MAYBE_INTERESTED', label: 'Maybe Interested', color: '#0284C7' },
        { key: 'NOT_INTERESTED', label: 'Not Interested', color: '#DC2626' },
        { key: 'NOT_ASSESSED', label: 'Not Assessed', color: '#94A3B8' },
      ];
      const interestItems = interestOrder.map((item) => ({
        ...item,
        count: interestCountMap.get(item.key) ?? 0,
      }));
      const interestTotal = interestItems.reduce((s, i) => s + i.count, 0);

      const callBuckets = new Map<string, { bucket: string; label: string; attempts: number; reachedIds: Set<string> }>();
      for (const c of callsInPeriod) {
        const b = this.bucketForDate(c.calledAt, granularity);
        const cur = callBuckets.get(b.bucket) || { ...b, attempts: 0, reachedIds: new Set<string>() };
        cur.attempts += 1;
        if (reached.includes(c.result)) {
          cur.reachedIds.add(c.leadId);
        }
        callBuckets.set(b.bucket, cur);
      }

      return {
        summary,
        charts: {
          granularity,
          newLeadsTrend: [...leadBuckets.values()].sort((a, b) => a.bucket.localeCompare(b.bucket)),
          interestBreakdown: {
            total: interestTotal,
            items: interestItems,
          },
          coldCallsTrend: [...callBuckets.values()]
            .sort((a, b) => a.bucket.localeCompare(b.bucket))
            .map((b) => ({
              bucket: b.bucket,
              label: b.label,
              attempts: b.attempts,
              uniqueLeadsReached: b.reachedIds.size,
            })),
        },
        refreshedAt: now.toISOString(),
      };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  private businessSearchWhere(q: LeadQueryDto): Prisma.BusinessWhereInput {
    const search = q.search?.trim();
    if (!search) return {};
    return {
      OR: [
        { businessCode: { contains: search, mode: 'insensitive' } },
        { name: { contains: search, mode: 'insensitive' } },
        { legalName: { contains: search, mode: 'insensitive' } },
        { category: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  private paymentDateWhere(range?: Prisma.DateTimeFilter): Prisma.SoftwarePaymentWhereInput {
    if (!range) return {};
    return {
      OR: [
        { paidAt: range },
        { paidAt: null, createdAt: range },
      ],
    };
  }

  private dedupeConfirmedPayments<
    T extends { id: string; gatewayPaymentId?: string | null; amountPaise: number; refundedPaise: number; currency: string; businessId: string }
  >(rows: T[]): T[] {
    const seen = new Set<string>();
    const unique: T[] = [];
    for (const row of rows) {
      const key = row.gatewayPaymentId ? `gw:${row.gatewayPaymentId}` : `id:${row.id}`;
      if (seen.has(key)) continue;
      seen.add(key);
      unique.push(row);
    }
    return unique;
  }

  async businessOverview(q: LeadQueryDto) {
    const now = new Date();
    const range = this.range(q);
    const searchWhere = this.businessSearchWhere(q);
    const registeredWhere: Prisma.BusinessWhereInput = {
      status: { not: 'PENDING' },
      ...searchWhere,
    };

    return this.db.$transaction(async (tx) => {
      const [
        totalRegistered,
        newRegistrations,
        activeBusinesses,
        deactivatedBusinesses,
        suspendedCount,
        deletedCount,
        pastDueCount,
        pendingCount,
      ] = await Promise.all([
        tx.business.count({ where: registeredWhere }),
        tx.business.count({ where: { ...registeredWhere, ...(range ? { createdAt: range } : {}) } }),
        tx.business.count({ where: { ...registeredWhere, status: 'ACTIVE', deletedAt: null } }),
        tx.business.count({
          where: {
            ...registeredWhere,
            OR: [{ status: { in: ['DELETED', 'SUSPENDED', 'PAST_DUE'] } }, { deletedAt: { not: null } }],
          },
        }),
        tx.business.count({ where: { ...registeredWhere, status: 'SUSPENDED', deletedAt: null } }),
        tx.business.count({ where: { ...registeredWhere, OR: [{ status: 'DELETED' }, { deletedAt: { not: null } }] } }),
        tx.business.count({ where: { ...registeredWhere, status: 'PAST_DUE', deletedAt: null } }),
        tx.business.count({ where: { status: 'PENDING', ...searchWhere } }),
      ]);

      let paymentDataAvailable = true;
      let paymentError: string | null = null;
      let businessesPaid = 0;
      let paymentsReceivedPaise = 0;
      let refundedPaise = 0;
      let confirmedPaymentCount = 0;
      let currency = 'INR';
      const granularity = this.resolveGranularity(range);

      const registrationsInPeriod = await tx.business.findMany({
        where: { ...registeredWhere, ...(range ? { createdAt: range } : {}) },
        select: { createdAt: true },
        orderBy: { createdAt: 'asc' },
      });
      const regBuckets = new Map<string, { bucket: string; label: string; count: number }>();
      for (const b of registrationsInPeriod) {
        const bk = this.bucketForDate(b.createdAt, granularity);
        const cur = regBuckets.get(bk.bucket) || { ...bk, count: 0 };
        cur.count += 1;
        regBuckets.set(bk.bucket, cur);
      }

      const payBuckets = new Map<string, { bucket: string; label: string; amountPaise: number; refundedPaise: number; paymentCount: number }>();

      try {
        const confirmedPayments = await tx.softwarePayment.findMany({
          where: {
            status: { in: ['CAPTURED', 'REFUNDED'] },
            business: registeredWhere,
            ...this.paymentDateWhere(range),
          },
          select: {
            id: true,
            businessId: true,
            gatewayPaymentId: true,
            amountPaise: true,
            refundedPaise: true,
            currency: true,
            paidAt: true,
            createdAt: true,
          },
        });
        const deduped = this.dedupeConfirmedPayments(confirmedPayments);
        const distinctBiz = new Set<string>();
        for (const p of deduped) {
          distinctBiz.add(p.businessId);
          paymentsReceivedPaise += p.amountPaise;
          refundedPaise += p.refundedPaise ?? 0;
          if (p.currency) currency = p.currency;
          const bk = this.bucketForDate(p.paidAt || p.createdAt, granularity);
          const cur = payBuckets.get(bk.bucket) || { ...bk, amountPaise: 0, refundedPaise: 0, paymentCount: 0 };
          cur.amountPaise += p.amountPaise;
          cur.refundedPaise += p.refundedPaise ?? 0;
          cur.paymentCount += 1;
          payBuckets.set(bk.bucket, cur);
        }
        businessesPaid = distinctBiz.size;
        confirmedPaymentCount = deduped.length;
      } catch (err) {
        paymentDataAvailable = false;
        paymentError = err instanceof Error ? err.message : 'Unable to verify business payment records';
      }

      const statusItems = [
        { status: 'ACTIVE', label: 'Active', count: activeBusinesses, color: '#16A34A' },
        { status: 'SUSPENDED', label: 'Suspended', count: suspendedCount, color: '#D97706' },
        { status: 'PAST_DUE', label: 'Past Due', count: pastDueCount, color: '#F59E0B' },
        { status: 'DELETED', label: 'Deleted', count: deletedCount, color: '#DC2626' },
        ...(pendingCount > 0 ? [{ status: 'PENDING', label: 'Pending', count: pendingCount, color: '#64748B' }] : []),
      ];

      return {
        summary: {
          totalRegistered: {
            count: totalRegistered,
            label: 'Current total (completed registration)',
          },
          newRegistrations: {
            count: newRegistrations,
            label: range ? 'Selected period (registration date)' : 'All completed registrations',
          },
          businessesPaid: {
            count: businessesPaid,
            available: paymentDataAvailable,
            label: range ? 'Selected period (distinct paying businesses)' : 'All time (distinct paying businesses)',
          },
          paymentsReceived: {
            amountPaise: paymentsReceivedPaise,
            refundedPaise,
            netPaise: paymentsReceivedPaise - refundedPaise,
            currency,
            paymentCount: confirmedPaymentCount,
            available: paymentDataAvailable,
            error: paymentError,
            label: range ? 'Selected period (platform payments)' : 'All time (platform payments)',
          },
          activeBusinesses: {
            count: activeBusinesses,
            label: 'Current total (ACTIVE)',
          },
          deactivatedBusinesses: {
            count: deactivatedBusinesses,
            breakdown: {
              suspended: suspendedCount,
              deleted: deletedCount,
              pastDue: pastDueCount,
              pending: pendingCount,
            },
            label: 'Current total (SUSPENDED, PAST_DUE, DELETED)',
          },
        },
        charts: {
          granularity,
          registrationsTrend: [...regBuckets.values()].sort((a, b) => a.bucket.localeCompare(b.bucket)),
          paymentsTrend: [...payBuckets.values()]
            .sort((a, b) => a.bucket.localeCompare(b.bucket))
            .map((b) => ({
              ...b,
              amountInr: Number((b.amountPaise / 100).toFixed(2)),
              refundedInr: Number((b.refundedPaise / 100).toFixed(2)),
              currency,
            })),
          statusBreakdown: {
            snapshotAt: now.toISOString(),
            total: totalRegistered + pendingCount,
            items: statusItems,
          },
        },
        refreshedAt: now.toISOString(),
      };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }

  async businessOverviewDrilldown(q: LeadQueryDto) {
    const metric: BusinessOverviewMetric = q.businessMetric ?? 'totalRegistered';
    const range = this.range(q);
    const searchWhere = this.businessSearchWhere(q);
    const registeredWhere: Prisma.BusinessWhereInput = {
      status: { not: 'PENDING' },
      ...searchWhere,
    };
    const page = q.page ?? 1;
    const limit = q.limit ?? 20;

    return this.db.$transaction(async (tx) => {
      const paymentWhere: Prisma.SoftwarePaymentWhereInput = {
        status: { in: ['CAPTURED', 'REFUNDED'] },
        ...this.paymentDateWhere(range),
      };

      let where: Prisma.BusinessWhereInput = registeredWhere;
      switch (metric) {
        case 'newRegistrations':
          where = { ...registeredWhere, ...(range ? { createdAt: range } : {}) };
          break;
        case 'activeBusinesses':
          where = { ...registeredWhere, status: 'ACTIVE', deletedAt: null };
          break;
        case 'deactivatedBusinesses':
          where = {
            ...registeredWhere,
            OR: [{ status: { in: ['DELETED', 'SUSPENDED', 'PAST_DUE'] } }, { deletedAt: { not: null } }],
          };
          break;
        case 'businessesPaid':
        case 'paymentsReceived':
          where = {
            ...registeredWhere,
            softwarePayments: { some: paymentWhere },
          };
          break;
        default:
          where = registeredWhere;
      }

      const [businesses, total] = await Promise.all([
        tx.business.findMany({
          where,
          select: {
            id: true,
            businessCode: true,
            name: true,
            legalName: true,
            category: true,
            status: true,
            deletedAt: true,
            createdAt: true,
            currency: true,
            softwarePayments: {
              where: paymentWhere,
              select: {
                id: true,
                businessId: true,
                planName: true,
                billingCycle: true,
                amountPaise: true,
                refundedPaise: true,
                currency: true,
                status: true,
                gateway: true,
                gatewayPaymentId: true,
                reference: true,
                paidAt: true,
                createdAt: true,
              },
              orderBy: [{ paidAt: 'desc' }, { createdAt: 'desc' }],
            },
          },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          skip: (page - 1) * limit,
          take: limit,
        }),
        tx.business.count({ where }),
      ]);

      const items = businesses.map((b) => {
        const deduped = this.dedupeConfirmedPayments(b.softwarePayments);
        const confirmedTotalPaise = deduped.reduce((sum, p) => sum + p.amountPaise, 0);
        const refundedTotalPaise = deduped.reduce((sum, p) => sum + (p.refundedPaise ?? 0), 0);
        const latestPayment = deduped[0] ?? null;
        return {
          id: b.id,
          businessCode: b.businessCode,
          name: b.name,
          legalName: b.legalName,
          category: b.category,
          status: b.deletedAt ? 'DELETED' : b.status,
          rawStatus: b.status,
          deletedAt: b.deletedAt,
          createdAt: b.createdAt,
          confirmedPaymentCount: deduped.length,
          confirmedTotalPaise,
          refundedTotalPaise,
          currency: latestPayment?.currency || b.currency || 'INR',
          latestPaidAt: latestPayment?.paidAt || latestPayment?.createdAt || null,
          payments: deduped,
        };
      });

      return { metric, items, total, page, limit };
    }, { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead });
  }
}
