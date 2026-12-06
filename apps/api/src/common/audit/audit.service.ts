import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { Prisma, PrismaClient } from '@prisma/client';
import { PrismaService } from '../../database/prisma.service';
import {
  type AuditOutcome,
  type AuditSourcePanel,
  getAuditContext,
  normalizeAuditIp,
} from './audit-context';
import { computeChangedFields, sanitizeAuditValue } from './audit-sanitizer';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isUuid = (v: string): boolean => UUID_REGEX.test(v);

type AuditDbClient = Pick<
  PrismaClient | Prisma.TransactionClient,
  'auditLog' | 'business' | '$executeRaw'
>;

export interface RecordBusinessAuditInput {
  businessId: string;
  businessCode?: string | null | undefined;
  actorId?: string | null | undefined;
  actorRole?: string | null | undefined;
  sourcePanel?: AuditSourcePanel | undefined;
  action: string;
  entityType: string;
  entityId?: string | null | undefined;
  recordId?: string | null | undefined;
  outcome?: AuditOutcome | undefined;
  before?: Record<string, unknown> | null | undefined;
  after?: Record<string, unknown> | null | undefined;
  changedFields?: string[] | undefined;
  idempotencyKey?: string | null | undefined;
  ipAddress?: string | null | undefined;
  requestId?: string | null | undefined;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);
  // Safe immutable cache: business_code never changes once assigned to a business_id
  private readonly businessCodeCache = new Map<string, string>();

  constructor(private readonly prisma: PrismaService) {}

  async hasRequestEvent(businessId: string, requestId: string): Promise<boolean> {
    return Boolean(await this.prisma.auditLog.findFirst({
      where: { businessId, requestId }, select: { id: true },
    }));
  }

  async resolveBusinessCode(
    businessId: string,
    db: Pick<PrismaClient | Prisma.TransactionClient, 'business'> = this.prisma,
  ): Promise<string | null> {
    const cached = this.businessCodeCache.get(businessId);
    if (cached) return cached;
    const biz = await db.business.findUnique({
      where: { id: businessId },
      select: { businessCode: true },
    });
    if (biz?.businessCode) {
      this.businessCodeCache.set(businessId, biz.businessCode);
      return biz.businessCode;
    }
    return null;
  }

  primeBusinessCode(businessId: string, businessCode: string): void {
    if (businessId && businessCode) {
      this.businessCodeCache.set(businessId, businessCode);
    }
  }

  /**
   * Appends a verified, sanitized business audit record using the supplied transaction
   * (for atomic durability with the business write) or the root PrismaService.
   */
  async record(
    input: RecordBusinessAuditInput,
    tx?: AuditDbClient,
  ): Promise<void> {
    const db: AuditDbClient = tx ?? this.prisma;
    const ctx = getAuditContext();

    const businessCode =
      input.businessCode || (await this.resolveBusinessCode(input.businessId, db));

    const actorIdRaw = input.actorId !== undefined ? input.actorId : ctx?.actorId;
    const actorId = actorIdRaw && isUuid(actorIdRaw) ? actorIdRaw : null;

    const actorRole =
      (input.actorRole !== undefined ? input.actorRole : ctx?.actorRole) ||
      (actorId ? 'USER' : 'SYSTEM');

    const sourcePanel: AuditSourcePanel =
      input.sourcePanel || ctx?.sourcePanel || 'SYSTEM';

    const idempotencyKey =
      (input.idempotencyKey !== undefined ? input.idempotencyKey : ctx?.idempotencyKey)?.slice(0, 128) ||
      null;

    const rawRecordId = input.recordId ?? input.entityId ?? null;
    const entityUuid =
      input.entityId && isUuid(input.entityId)
        ? input.entityId
        : rawRecordId && isUuid(rawRecordId)
          ? rawRecordId
          : null;
    const recordId = rawRecordId ? String(rawRecordId).slice(0, 160) : entityUuid;

    const sanitizedBefore =
      input.before !== undefined && input.before !== null
        ? (sanitizeAuditValue(input.before) as Prisma.InputJsonValue)
        : undefined;
    const sanitizedAfter =
      input.after !== undefined && input.after !== null
        ? (sanitizeAuditValue(input.after) as Prisma.InputJsonValue)
        : undefined;

    const changedFields =
      input.changedFields ??
      (input.before && input.after
        ? computeChangedFields(
            input.before as Record<string, unknown>,
            input.after as Record<string, unknown>,
          )
        : []);

    const ipAddress = normalizeAuditIp(
      input.ipAddress !== undefined ? input.ipAddress : ctx?.ipAddress,
    );

    const candidateReqId = input.requestId ?? ctx?.requestId;
    const requestId = candidateReqId && isUuid(candidateReqId) ? candidateReqId : randomUUID();
    const outcome: AuditOutcome = input.outcome || 'SUCCESS';
    const action = input.action.slice(0, 120);
    const entityType = input.entityType.slice(0, 100);

    // If an idempotencyKey is present, deduplicate atomically so retries never create duplicate audit entries
    if (idempotencyKey) {
      const existing = await db.auditLog.findFirst({
        where: {
          businessId: input.businessId,
          idempotencyKey,
          action,
        },
        select: { id: true },
      });
      if (existing) {
        if (ctx) ctx.auditRecordedCount += 1;
        return;
      }
    }

    try {
      await db.auditLog.createMany({
        skipDuplicates: true,
        data: {
          id: randomUUID(),
          businessId: input.businessId,
          businessCode,
          actorId,
          actorRole: actorRole.slice(0, 64),
          sourcePanel,
          action,
          entityType,
          entityId: entityUuid,
          recordId,
          outcome,
          changedFields,
          ...(sanitizedBefore !== undefined ? { before: sanitizedBefore } : {}),
          ...(sanitizedAfter !== undefined ? { after: sanitizedAfter } : {}),
          idempotencyKey,
          ipAddress,
          requestId,
        },
      });
      if (ctx) {
        ctx.auditRecordedCount += 1;
      }
    } catch (err: unknown) {
      this.logger.error({ err, action, businessId: input.businessId }, 'Failed to write business audit log');
      throw err;
    }
  }
}
