import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { calculateHotelFolioFinancials } from '../hotel/hotel-folio-financials';
import type {
  LookupVipPassDto,
  RedeemVipPassDto,
  SendVipPassOtpDto,
  UpdateVipPassStatusDto,
  UpsertVipPassConfigDto,
} from './vip-pass.dto';
import {
  computeVipPassDiscount,
  evaluateVipPassState,
  generateOtpCode,
  generateVipPassNumber,
  hashVipOtp,
  maskEmail,
  maskPhone,
  normalizePassNumber,
  verifyVipOtpHash,
} from './vip-pass.rules';

export interface VipPassUnlockResult {
  unlocked: boolean;
  passId: string;
  passNumber: string;
  passName: string;
  holderName: string;
  validUntil: string;
  qualifyingSpend: number;
  discountType: string;
  discountValue: number;
}

@Injectable()
export class VipPassService {
  private readonly logger = new Logger(VipPassService.name);

  constructor(
    private readonly tenants: TenantPrismaService,
    private readonly prisma: PrismaService,
  ) {}

  async getConfig(businessId: string) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const existing = await tx.vipPassConfig.findUnique({ where: { businessId } });
      if (existing) return this.serializeConfig(existing);
      return {
        id: null,
        businessId,
        enabled: false,
        passName: 'Royal VIP Pass',
        minSpendThreshold: 10000,
        validityDays: 365,
        discountType: 'PERCENT',
        discountValue: 10,
        maxDiscountPerVisit: 1500,
        minBillAmount: 0,
        maxVisitsPerPass: null,
        requireOtpVerification: true,
        requireIdMatch: true,
        termsText: 'Non-transferable. Original pass holder verification via OTP or ID is required at front desk checkout.',
        updatedAt: null,
      };
    });
  }

  async upsertConfig(businessId: string, dto: UpsertVipPassConfigDto) {
    if (dto.discountType === 'PERCENT' && dto.discountValue > 90) {
      throw new DomainException(
        ErrorCode.VALIDATION_FAILED,
        'Percentage discount per visit cannot exceed 90%',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.tenants.forTenant(businessId, async (tx) => {
      const saved = await tx.vipPassConfig.upsert({
        where: { businessId },
        create: {
          id: uuidv7(),
          businessId,
          enabled: dto.enabled,
          passName: dto.passName?.trim() || 'Royal VIP Pass',
          minSpendThreshold: new Prisma.Decimal(dto.minSpendThreshold),
          validityDays: dto.validityDays,
          discountType: dto.discountType,
          discountValue: new Prisma.Decimal(dto.discountValue),
          maxDiscountPerVisit:
            dto.maxDiscountPerVisit !== undefined && dto.maxDiscountPerVisit !== null
              ? new Prisma.Decimal(dto.maxDiscountPerVisit)
              : null,
          minBillAmount: new Prisma.Decimal(dto.minBillAmount ?? 0),
          maxVisitsPerPass: dto.maxVisitsPerPass ?? null,
          requireOtpVerification: dto.requireOtpVerification ?? true,
          requireIdMatch: dto.requireIdMatch ?? true,
          termsText:
            dto.termsText?.trim() ||
            'Non-transferable. Original pass holder verification via OTP or ID is required at front desk checkout.',
        },
        update: {
          enabled: dto.enabled,
          ...(dto.passName !== undefined ? { passName: dto.passName.trim() || 'Royal VIP Pass' } : {}),
          minSpendThreshold: new Prisma.Decimal(dto.minSpendThreshold),
          validityDays: dto.validityDays,
          discountType: dto.discountType,
          discountValue: new Prisma.Decimal(dto.discountValue),
          maxDiscountPerVisit:
            dto.maxDiscountPerVisit !== undefined && dto.maxDiscountPerVisit !== null
              ? new Prisma.Decimal(dto.maxDiscountPerVisit)
              : null,
          minBillAmount: new Prisma.Decimal(dto.minBillAmount ?? 0),
          maxVisitsPerPass: dto.maxVisitsPerPass ?? null,
          ...(dto.requireOtpVerification !== undefined ? { requireOtpVerification: dto.requireOtpVerification } : {}),
          ...(dto.requireIdMatch !== undefined ? { requireIdMatch: dto.requireIdMatch } : {}),
          ...(dto.termsText !== undefined ? { termsText: dto.termsText.trim() } : {}),
        },
      });
      return this.serializeConfig(saved);
    });
  }

  async listPasses(businessId: string, filters?: { search?: string | undefined; status?: string | undefined }) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const now = new Date();
      const search = filters?.search?.trim();
      const statusFilter = filters?.status?.trim().toUpperCase();

      const where: Prisma.CustomerVipPassWhereInput = {
        businessId,
        ...(search
          ? {
              OR: [
                { passNumber: { contains: search, mode: 'insensitive' } },
                { holderName: { contains: search, mode: 'insensitive' } },
                { holderPhone: { contains: search, mode: 'insensitive' } },
                { holderEmail: { contains: search, mode: 'insensitive' } },
              ],
            }
          : {}),
      };

      const [passes, redemptions, redemptionAgg] = await Promise.all([
        tx.customerVipPass.findMany({
          where,
          orderBy: { createdAt: 'desc' },
          take: 250,
        }),
        tx.vipPassRedemption.findMany({
          where: { businessId },
          include: {
            pass: { select: { passNumber: true, holderName: true, holderPhone: true, passName: true } },
          },
          orderBy: { redeemedAt: 'desc' },
          take: 50,
        }),
        tx.vipPassRedemption.aggregate({
          where: { businessId },
          _count: { id: true },
          _sum: { discountApplied: true, billAmount: true },
        }),
      ]);

      const serialized = passes
        .map((pass) => this.serializePass(pass, now))
        .filter((pass) => !statusFilter || statusFilter === 'ALL' || pass.effectiveStatus === statusFilter);

      const activeCount = serialized.filter((p) => p.effectiveStatus === 'ACTIVE').length;
      const expiredCount = serialized.filter((p) => p.effectiveStatus === 'EXPIRED').length;
      const revokedCount = serialized.filter((p) => p.effectiveStatus === 'REVOKED').length;

      return {
        stats: {
          totalIssued: passes.length,
          activePasses: activeCount,
          expiredPasses: expiredCount,
          revokedPasses: revokedCount,
          totalRedemptions: redemptionAgg._count.id,
          totalDiscountGiven: Number(redemptionAgg._sum.discountApplied ?? 0),
          totalVerifiedBills: Number(redemptionAgg._sum.billAmount ?? 0),
        },
        passes: serialized,
        recentRedemptions: redemptions.map((r) => ({
          id: r.id,
          passId: r.passId,
          passNumber: r.pass.passNumber,
          passName: r.pass.passName,
          holderName: r.pass.holderName,
          holderPhone: r.pass.holderPhone,
          bookingId: r.bookingId,
          folioId: r.folioId,
          billAmount: Number(r.billAmount),
          discountApplied: Number(r.discountApplied),
          verificationMethod: r.verificationMethod,
          idVerifiedLast4: r.idVerifiedLast4,
          otpVerifiedAt: r.otpVerifiedAt,
          redeemedAt: r.redeemedAt,
        })),
      };
    });
  }

  async updatePassStatus(businessId: string, passId: string, dto: UpdateVipPassStatusDto) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const pass = await tx.customerVipPass.findFirst({ where: { id: passId, businessId } });
      if (!pass) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'VIP Pass not found', HttpStatus.NOT_FOUND);
      }
      const config = await tx.vipPassConfig.findUnique({ where: { businessId } });
      const defaultDays = config?.validityDays ?? 365;
      const now = new Date();

      let data: Prisma.CustomerVipPassUpdateInput;
      if (dto.action === 'REVOKE') {
        data = { status: 'REVOKED', revokedReason: dto.reason?.trim() || 'Revoked by hotel admin' };
      } else if (dto.action === 'RENEW') {
        const days = dto.extendDays ?? defaultDays;
        data = {
          status: 'ACTIVE',
          validFrom: now,
          validUntil: new Date(now.getTime() + days * 86400000),
          visitsUsed: 0,
          revokedReason: null,
        };
      } else if (dto.action === 'EXTEND') {
        const days = dto.extendDays ?? 90;
        const base = pass.validUntil.getTime() > now.getTime() ? pass.validUntil : now;
        data = {
          status: 'ACTIVE',
          validUntil: new Date(base.getTime() + days * 86400000),
          revokedReason: null,
        };
      } else {
        data = { status: 'ACTIVE', revokedReason: null };
      }

      const updated = await tx.customerVipPass.update({ where: { id: pass.id }, data });
      return this.serializePass(updated, now);
    });
  }

  async lookupPass(businessId: string, dto: LookupVipPassDto) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const passNumber = normalizePassNumber(dto.passNumber);
      const [pass, config] = await Promise.all([
        tx.customerVipPass.findFirst({ where: { businessId, passNumber } }),
        tx.vipPassConfig.findUnique({ where: { businessId } }),
      ]);

      if (!pass) {
        throw new DomainException(
          ErrorCode.RESOURCE_NOT_FOUND,
          `No VIP Pass found with number ${passNumber} for this business`,
          HttpStatus.NOT_FOUND,
        );
      }

      const now = new Date();
      const state = evaluateVipPassState(pass, now);
      if (!state.usable) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          state.reason || 'VIP Pass is not active',
          HttpStatus.CONFLICT,
        );
      }

      const discountPreview =
        dto.billAmount && dto.billAmount > 0
          ? computeVipPassDiscount({
              billAmount: dto.billAmount,
              discountType: pass.discountType,
              discountValue: Number(pass.discountValue),
              maxDiscountPerVisit: pass.maxDiscountPerVisit ? Number(pass.maxDiscountPerVisit) : null,
              minBillAmount: Number(pass.minBillAmount),
            })
          : null;

      return {
        pass: this.serializePass(pass, now),
        holder: {
          name: pass.holderName,
          phone: pass.holderPhone,
          maskedPhone: maskPhone(pass.holderPhone),
          email: pass.holderEmail,
          maskedEmail: maskEmail(pass.holderEmail),
        },
        verification: {
          requireOtpVerification: config?.requireOtpVerification ?? true,
          requireIdMatch: config?.requireIdMatch ?? true,
        },
        discountPreview,
      };
    });
  }

  async sendVerificationOtp(businessId: string, dto: SendVipPassOtpDto) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const passNumber = normalizePassNumber(dto.passNumber);
      const pass = await tx.customerVipPass.findFirst({ where: { businessId, passNumber } });
      if (!pass) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'VIP Pass not found', HttpStatus.NOT_FOUND);
      }

      const now = new Date();
      const state = evaluateVipPassState(pass, now);
      if (!state.usable) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          state.reason || 'VIP Pass is not active',
          HttpStatus.CONFLICT,
        );
      }

      // Rate-limit OTP resend: 20 seconds cooldown per pass
      const recent = await tx.vipPassOtpChallenge.findFirst({
        where: {
          businessId,
          passId: pass.id,
          consumedAt: null,
          createdAt: { gt: new Date(now.getTime() - 20_000) },
        },
        orderBy: { createdAt: 'desc' },
      });
      if (recent) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          'Please wait 20 seconds before requesting another verification OTP',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      const otpCode = generateOtpCode();
      const sentTo = pass.holderPhone || pass.holderEmail || pass.holderName;
      const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);

      await tx.vipPassOtpChallenge.create({
        data: {
          id: uuidv7(),
          businessId,
          passId: pass.id,
          codeHash: hashVipOtp(pass.id, otpCode),
          sentTo,
          expiresAt,
        },
      });

      this.logger.log(
        `[VIP Pass OTP] Pass ${pass.passNumber} (${pass.holderName}) OTP issued for ${maskPhone(pass.holderPhone) || maskEmail(pass.holderEmail) || 'holder'}`,
      );

      const isProd = process.env.NODE_ENV === 'production';
      return {
        sent: true,
        passNumber: pass.passNumber,
        sentToMasked: maskPhone(pass.holderPhone) || maskEmail(pass.holderEmail) || 'Registered Guest',
        expiresInSeconds: 300,
        ...(isProd ? {} : { devOtpCode: otpCode }),
      };
    });
  }

  async redeemPass(businessId: string, actorUserId: string, idempotencyKey: string, dto: RedeemVipPassDto) {
    if (!idempotencyKey?.trim()) {
      throw new DomainException(
        ErrorCode.IDEMPOTENCY_KEY_REQUIRED,
        'Idempotency-Key header is required',
        HttpStatus.BAD_REQUEST,
      );
    }

    return this.tenants.forTenant(businessId, async (tx) => {
      const existingRedemption = await tx.vipPassRedemption.findUnique({
        where: { businessId_idempotencyKey: { businessId, idempotencyKey: idempotencyKey.trim() } },
        include: { pass: true },
      });
      if (existingRedemption) {
        return {
          idempotentReplay: true,
          redemptionId: existingRedemption.id,
          passNumber: existingRedemption.pass.passNumber,
          holderName: existingRedemption.pass.holderName,
          billAmount: Number(existingRedemption.billAmount),
          discountApplied: Number(existingRedemption.discountApplied),
          netBillAmount: Number((Number(existingRedemption.billAmount) - Number(existingRedemption.discountApplied)).toFixed(2)),
          verificationMethod: existingRedemption.verificationMethod,
          visitsUsed: existingRedemption.pass.visitsUsed,
          folioApplied: Boolean(existingRedemption.folioId),
        };
      }

      const passNumber = normalizePassNumber(dto.passNumber);
      const lockedRows = await tx.$queryRaw<Array<{ id: string }>>(
        Prisma.sql`SELECT id FROM customer_vip_passes WHERE business_id = ${businessId}::uuid AND pass_number = ${passNumber} FOR UPDATE`,
      );
      if (!lockedRows.length) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'VIP Pass not found for this business', HttpStatus.NOT_FOUND);
      }

      const [pass, config] = await Promise.all([
        tx.customerVipPass.findUniqueOrThrow({ where: { id: lockedRows[0]!.id } }),
        tx.vipPassConfig.findUnique({ where: { businessId } }),
      ]);

      const now = new Date();
      const state = evaluateVipPassState(pass, now);
      if (!state.usable) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          state.reason || 'VIP Pass cannot be redeemed',
          HttpStatus.CONFLICT,
        );
      }

      const requireOtp = config?.requireOtpVerification ?? true;
      const requireIdMatch = config?.requireIdMatch ?? true;
      let otpVerifiedAt: Date | null = null;
      let verificationMethod = 'STAFF_IDENTITY_VERIFIED';

      if (dto.otpCode?.trim()) {
        const challenge = await tx.vipPassOtpChallenge.findFirst({
          where: { businessId, passId: pass.id, consumedAt: null },
          orderBy: { createdAt: 'desc' },
        });
        if (!challenge || challenge.expiresAt.getTime() < now.getTime()) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'Verification OTP has expired. Please send a new OTP to the original pass holder.',
            HttpStatus.BAD_REQUEST,
          );
        }
        if (challenge.attempts >= challenge.maxAttempts) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'Too many incorrect OTP attempts. Please request a fresh OTP.',
            HttpStatus.TOO_MANY_REQUESTS,
          );
        }
        const matched = verifyVipOtpHash(pass.id, dto.otpCode, challenge.codeHash);
        if (!matched) {
          await this.tenants.forTenant(businessId, (own) => own.vipPassOtpChallenge.update({
            where: { id: challenge.id },
            data: { attempts: { increment: 1 } },
          }));
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'Invalid verification OTP. Ask the original VIP Pass holder for the 6-digit code.',
            HttpStatus.BAD_REQUEST,
          );
        }
        otpVerifiedAt = now;
        verificationMethod = 'OTP_VERIFIED';
        await tx.vipPassOtpChallenge.update({
          where: { id: challenge.id },
          data: { consumedAt: now },
        });
      } else if (requireOtp) {
        // Allow fallback only if requireIdMatch is enabled AND staff explicitly verified original holder ID last 4 digits
        const cleanId = dto.idLast4?.trim() || '';
        if (!requireIdMatch || !dto.staffConfirmedIdentity || !/^\d{4}$/.test(cleanId)) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'Original-person re-verification required: enter the 6-digit OTP sent to the pass holder (or confirm holder ID last 4 digits).',
            HttpStatus.BAD_REQUEST,
          );
        }
        verificationMethod = 'PHONE_AND_ID_VERIFIED';
      } else if (requireIdMatch) {
        if (!dto.staffConfirmedIdentity) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'Please confirm that the guest at the front desk matches the original VIP Pass holder.',
            HttpStatus.BAD_REQUEST,
          );
        }
        verificationMethod = 'PHONE_AND_ID_VERIFIED';
      }

      const discount = computeVipPassDiscount({
        billAmount: dto.billAmount,
        discountType: pass.discountType,
        discountValue: Number(pass.discountValue),
        maxDiscountPerVisit: pass.maxDiscountPerVisit ? Number(pass.maxDiscountPerVisit) : null,
        minBillAmount: Number(pass.minBillAmount),
      });

      if (!discount.eligible || discount.discountAmount <= 0) {
        throw new DomainException(
          ErrorCode.VALIDATION_FAILED,
          discount.reason || 'Bill does not qualify for a VIP Pass discount',
          HttpStatus.BAD_REQUEST,
        );
      }

      // If bookingId or folioId provided, verify no duplicate VIP pass discount on the same folio
      let targetFolioId: string | null = null;
      let targetBookingId: string | null = dto.bookingId ?? null;
      let updatedFolioFinancials: { chargeTotal: number; paymentTotal: number; balance: number; status: string } | null = null;

      if (dto.folioId || dto.bookingId) {
        const folio = await tx.hotelFolio.findFirst({
          where: {
            businessId,
            ...(dto.folioId ? { id: dto.folioId } : { bookingId: dto.bookingId! }),
            status: { in: ['OPEN', 'SETTLED'] },
          },
        });
        if (!folio) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'Open hotel folio not found for this booking',
            HttpStatus.CONFLICT,
          );
        }
        const alreadyApplied = await tx.vipPassRedemption.findFirst({
          where: { businessId, folioId: folio.id },
        });
        if (alreadyApplied) {
          throw new DomainException(
            ErrorCode.VALIDATION_FAILED,
            'A VIP Pass discount has already been applied to this folio',
            HttpStatus.CONFLICT,
          );
        }
        targetFolioId = folio.id;
        targetBookingId = folio.bookingId;
      }

      const redemptionId = uuidv7();
      const nextVisitsUsed = pass.visitsUsed + 1;
      const nextStatus = pass.maxVisits !== null && nextVisitsUsed >= pass.maxVisits ? 'EXHAUSTED' : 'ACTIVE';

      await tx.customerVipPass.update({
        where: { id: pass.id },
        data: {
          visitsUsed: nextVisitsUsed,
          lastUsedAt: now,
          status: nextStatus,
        },
      });

      await tx.vipPassRedemption.create({
        data: {
          id: redemptionId,
          businessId,
          passId: pass.id,
          customerId: pass.customerId,
          bookingId: targetBookingId,
          folioId: targetFolioId,
          billAmount: new Prisma.Decimal(dto.billAmount),
          discountApplied: new Prisma.Decimal(discount.discountAmount),
          verifiedByUserId: actorUserId,
          verificationMethod,
          otpVerifiedAt,
          idVerifiedLast4: dto.idLast4?.trim() || null,
          idempotencyKey: idempotencyKey.trim(),
        },
      });

      if (targetFolioId && targetBookingId) {
        const negativeDiscount = new Prisma.Decimal(-discount.discountAmount);
        await tx.hotelFolioCharge.create({
          data: {
            id: uuidv7(),
            businessId,
            folioId: targetFolioId,
            type: 'OTHER',
            description: `${pass.passName} Discount (${pass.passNumber})`,
            quantity: new Prisma.Decimal(1),
            unitPrice: negativeDiscount,
            taxableValue: negativeDiscount,
            taxAmount: new Prisma.Decimal(0),
            total: negativeDiscount,
            sourceType: 'VIP_PASS',
            sourceId: redemptionId,
            postedBy: actorUserId,
          },
        });

        const [charges, payments] = await Promise.all([
          tx.hotelFolioCharge.findMany({ where: { businessId, folioId: targetFolioId }, select: { total: true, voidedAt: true } }),
          tx.hotelFolioPayment.findMany({ where: { businessId, folioId: targetFolioId }, select: { amount: true } }),
        ]);
        updatedFolioFinancials = calculateHotelFolioFinancials({
          charges: charges.map((c) => ({ total: c.total.toString(), voidedAt: c.voidedAt })),
          payments: payments.map((p) => ({ amount: p.amount.toString() })),
        });
        await tx.hotelFolio.update({
          where: { id: targetFolioId },
          data: {
            chargeTotal: new Prisma.Decimal(updatedFolioFinancials.chargeTotal),
            paymentTotal: new Prisma.Decimal(updatedFolioFinancials.paymentTotal),
            balance: new Prisma.Decimal(updatedFolioFinancials.balance),
            status: updatedFolioFinancials.status as 'OPEN' | 'SETTLED',
          },
        });
        await tx.hotelBooking.update({
          where: { id: targetBookingId },
          data: {
            grandTotal: new Prisma.Decimal(updatedFolioFinancials.chargeTotal),
            paidAmount: new Prisma.Decimal(updatedFolioFinancials.paymentTotal),
            balanceAmount: new Prisma.Decimal(updatedFolioFinancials.balance),
            version: { increment: 1 },
          },
        });
      }

      await tx.outboxEvent.create({
        data: {
          id: uuidv7(),
          businessId,
          eventType: 'vip_pass.redeemed',
          aggregateId: pass.id,
          payload: {
            passNumber: pass.passNumber,
            customerId: pass.customerId,
            discountApplied: discount.discountAmount,
            verificationMethod,
            bookingId: targetBookingId,
          },
        },
      });

      return {
        idempotentReplay: false,
        redemptionId,
        passNumber: pass.passNumber,
        passName: pass.passName,
        holderName: pass.holderName,
        billAmount: dto.billAmount,
        discountApplied: discount.discountAmount,
        netBillAmount: discount.netBillAmount,
        verificationMethod,
        visitsUsed: nextVisitsUsed,
        remainingVisits: pass.maxVisits !== null ? Math.max(0, pass.maxVisits - nextVisitsUsed) : null,
        folioApplied: Boolean(targetFolioId),
        folio: updatedFolioFinancials,
      };
    });
  }

  /** Where a customer's spend towards the next pass starts counting. */
  private async qualifyingSince(db: Prisma.TransactionClient, businessId: string, customerId: string, validityDays: number, now: Date) {
    const window = new Date(now.getTime() - validityDays * 86400000);
    const last = await db.customerVipPass.findFirst({ where: { businessId, customerId }, orderBy: { unlockedAt: 'desc' }, select: { unlockedAt: true } });
    return last && last.unlockedAt > window ? last.unlockedAt : window;
  }

  /** What the pass has given away and brought in, so the owner can judge the offer. */
  async summary(businessId: string) {
    return this.tenants.forTenant(businessId, async (tx) => {
      const now = new Date();
      const month = new Date(now.getTime() - 30 * 86400000);
      const live = { businessId, status: 'ACTIVE', validUntil: { gt: now } };
      const [active, expiring, used, holders] = await Promise.all([
        tx.customerVipPass.count({ where: live }),
        tx.customerVipPass.count({ where: { ...live, validUntil: { gt: now, lte: new Date(now.getTime() + 30 * 86400000) } } }),
        tx.vipPassRedemption.aggregate({ where: { businessId, redeemedAt: { gte: month } }, _sum: { discountApplied: true, billAmount: true }, _count: true }),
        tx.customerVipPass.findMany({ where: live, select: { customerId: true }, take: 5000 }),
      ]);
      const spend = holders.length
        ? await tx.salesDocument.aggregate({
          where: { businessId, customerId: { in: holders.map((holder) => holder.customerId) }, status: { in: ['FINALIZED', 'PAID', 'PARTIALLY_PAID'] }, createdAt: { gte: month }, payments: { none: { status: 'REFUNDED' } } },
          _sum: { grandTotal: true },
        })
        : null;
      return {
        activePasses: active,
        expiringIn30Days: expiring,
        usesIn30Days: used._count,
        discountGivenIn30Days: Number(used._sum.discountApplied ?? 0),
        holderSpendIn30Days: Number(spend?._sum.grandTotal ?? 0),
      };
    });
  }

  /**
   * Called inside an existing tenant transaction (e.g. HotelOperationsService.checkOut)
   * to evaluate whether the customer has crossed the business's VIP Pass spend threshold.
   */
  async evaluateSpendQualificationTx(
    tx: Prisma.TransactionClient,
    params: {
      businessId: string;
      customerId: string;
      guestName?: string | null | undefined;
      guestPhone?: string | null | undefined;
      guestEmail?: string | null | undefined;
    },
  ): Promise<VipPassUnlockResult | null> {
    const config = await tx.vipPassConfig.findUnique({ where: { businessId: params.businessId } });
    if (!config || !config.enabled) return null;

    const now = new Date();
    const existingActive = await tx.customerVipPass.findFirst({
      where: {
        businessId: params.businessId,
        customerId: params.customerId,
        status: 'ACTIVE',
        validUntil: { gt: now },
      },
    });
    if (existingActive) return null;

    // Only spending since the last pass was issued counts, and only within one validity period.
    // Without this an expired or used-up pass would be issued again on the very next bill.
    const since = await this.qualifyingSince(tx, params.businessId, params.customerId, config.validityDays, now);
    const [hotelAgg, salesAgg, user] = await Promise.all([
      tx.hotelBooking.aggregate({
        where: {
          businessId: params.businessId,
          customerUserId: params.customerId,
          status: 'CHECKED_OUT',
          createdAt: { gt: since },
        },
        _sum: { paidAmount: true, grandTotal: true },
      }),
      tx.salesDocument.aggregate({
        where: {
          businessId: params.businessId,
          customerId: params.customerId,
          status: { in: ['FINALIZED', 'PAID', 'PARTIALLY_PAID'] },
          // Money given back does not count towards earning a pass.
          payments: { none: { status: 'REFUNDED' } },
          createdAt: { gt: since },
        },
        _sum: { grandTotal: true },
      }),
      tx.user.findUnique({
        where: { id: params.customerId },
        select: { name: true, phone: true, email: true },
      }),
    ]);

    const hotelSpend = Math.max(Number(hotelAgg._sum.paidAmount ?? 0), Number(hotelAgg._sum.grandTotal ?? 0));
    const posSpend = Number(salesAgg._sum.grandTotal ?? 0);
    const cumulativeSpend = Number((hotelSpend + posSpend).toFixed(2));
    const threshold = Number(config.minSpendThreshold);

    if (cumulativeSpend < threshold) return null;

    let passNumber = generateVipPassNumber(now);
    for (let attempt = 0; attempt < 5; attempt++) {
      const collision = await tx.customerVipPass.findUnique({ where: { passNumber }, select: { id: true } });
      if (!collision) break;
      passNumber = generateVipPassNumber(now);
    }

    const validUntil = new Date(now.getTime() + config.validityDays * 86400000);
    const holderName = user?.name?.trim() || params.guestName?.trim() || 'VIP Guest';
    const holderPhone = user?.phone?.trim() || params.guestPhone?.trim() || null;
    const holderEmail = user?.email?.trim() || params.guestEmail?.trim() || null;

    const created = await tx.customerVipPass.create({
      data: {
        id: uuidv7(),
        businessId: params.businessId,
        customerId: params.customerId,
        passNumber,
        passName: config.passName,
        status: 'ACTIVE',
        holderName,
        holderPhone,
        holderEmail,
        qualifyingSpend: new Prisma.Decimal(cumulativeSpend),
        unlockedAt: now,
        validFrom: now,
        validUntil,
        discountType: config.discountType,
        discountValue: config.discountValue,
        maxDiscountPerVisit: config.maxDiscountPerVisit,
        minBillAmount: config.minBillAmount,
        maxVisits: config.maxVisitsPerPass,
      },
    });

    await tx.outboxEvent.create({
      data: {
        id: uuidv7(),
        businessId: params.businessId,
        eventType: 'vip_pass.unlocked',
        aggregateId: created.id,
        payload: {
          customerId: params.customerId,
          passNumber: created.passNumber,
          passName: created.passName,
          qualifyingSpend: cumulativeSpend,
          validUntil: validUntil.toISOString(),
        },
      },
    });

    return {
      unlocked: true,
      passId: created.id,
      passNumber: created.passNumber,
      passName: created.passName,
      holderName: created.holderName,
      validUntil: validUntil.toISOString(),
      qualifyingSpend: cumulativeSpend,
      discountType: created.discountType,
      discountValue: Number(created.discountValue),
    };
  }

  /**
   * Customer-facing endpoint: returns all unlocked VIP Passes + spend progress for enabled businesses
   * where the customer has spent > ₹0 but not yet unlocked a VIP Pass.
   */
  async listCustomerVipPasses(customerId: string) {
    const now = new Date();
    const [passes, enabledConfigs] = await Promise.all([
      this.prisma.customerVipPass.findMany({
        where: { customerId },
        orderBy: [{ status: 'asc' }, { validUntil: 'desc' }],
      }),
      this.prisma.vipPassConfig.findMany({
        where: { enabled: true },
      }),
    ]);

    const businessIds = Array.from(
      new Set([...passes.map((p) => p.businessId), ...enabledConfigs.map((c) => c.businessId)]),
    );
    const businesses = businessIds.length
      ? await this.prisma.business.findMany({
          where: { id: { in: businessIds } },
          select: { id: true, name: true, category: true },
        })
      : [];
    const bizMap = new Map(businesses.map((b) => [b.id, b]));

    const activePassBizIds = new Set(
      passes
        .filter((p) => evaluateVipPassState(p, now).usable)
        .map((p) => p.businessId),
    );

    // Compute spend progress for enabled businesses where customer does not yet hold an active VIP pass
    const progressConfigs = enabledConfigs.filter((c) => !activePassBizIds.has(c.businessId));
    const progressBizIds = progressConfigs.map((c) => c.businessId);

    const [hotelSpendGroups, posSpendGroups] = progressBizIds.length
      ? await Promise.all([
          this.prisma.hotelBooking.groupBy({
            by: ['businessId'],
            where: {
              customerUserId: customerId,
              businessId: { in: progressBizIds },
              status: { in: ['CHECKED_OUT', 'CHECKED_IN', 'CONFIRMED'] },
            },
            _sum: { paidAmount: true },
          }),
          this.prisma.salesDocument.groupBy({
            by: ['businessId'],
            where: {
              customerId,
              businessId: { in: progressBizIds },
              status: { in: ['FINALIZED', 'PAID', 'PARTIALLY_PAID'] },
            },
            _sum: { grandTotal: true },
          }),
        ])
      : [[], []];

    const spendByBiz = new Map<string, number>();
    for (const row of hotelSpendGroups) {
      spendByBiz.set(row.businessId, (spendByBiz.get(row.businessId) ?? 0) + Number(row._sum.paidAmount ?? 0));
    }
    for (const row of posSpendGroups) {
      spendByBiz.set(row.businessId, (spendByBiz.get(row.businessId) ?? 0) + Number(row._sum.grandTotal ?? 0));
    }

    // Where an earlier pass or the validity period cuts the count, count again from there.
    for (const cfg of progressConfigs) {
      if (!spendByBiz.get(cfg.businessId)) continue;
      const since = await this.qualifyingSince(this.prisma, cfg.businessId, customerId, cfg.validityDays, now);
      const [hotel, sales] = await Promise.all([
        this.prisma.hotelBooking.aggregate({ where: { businessId: cfg.businessId, customerUserId: customerId, status: { in: ['CHECKED_OUT', 'CHECKED_IN', 'CONFIRMED'] }, createdAt: { gt: since } }, _sum: { paidAmount: true } }),
        this.prisma.salesDocument.aggregate({ where: { businessId: cfg.businessId, customerId, status: { in: ['FINALIZED', 'PAID', 'PARTIALLY_PAID'] }, payments: { none: { status: 'REFUNDED' } }, createdAt: { gt: since } }, _sum: { grandTotal: true } }),
      ]);
      spendByBiz.set(cfg.businessId, Number(hotel._sum.paidAmount ?? 0) + Number(sales._sum.grandTotal ?? 0));
    }

    const progress = progressConfigs
      .map((cfg) => {
        const currentSpend = Number((spendByBiz.get(cfg.businessId) ?? 0).toFixed(2));
        const threshold = Number(cfg.minSpendThreshold);
        const remaining = Number(Math.max(0, threshold - currentSpend).toFixed(2));
        const biz = bizMap.get(cfg.businessId);
        return {
          businessId: cfg.businessId,
          businessName: biz?.name || 'Hotel Partner',
          businessCategory: biz?.category || 'HOTEL',
          logoUrl: null,
          passName: cfg.passName,
          currentSpend,
          minSpendThreshold: threshold,
          remainingToUnlock: remaining,
          progressPct: threshold > 0 ? Math.min(100, Math.round((currentSpend / threshold) * 100)) : 0,
          discountType: cfg.discountType,
          discountValue: Number(cfg.discountValue),
          maxDiscountPerVisit: cfg.maxDiscountPerVisit ? Number(cfg.maxDiscountPerVisit) : null,
          validityDays: cfg.validityDays,
        };
      })
      .filter((item) => item.currentSpend > 0)
      .sort((a, b) => b.progressPct - a.progressPct);

    return {
      passes: passes.map((p) => {
        const biz = bizMap.get(p.businessId);
        const serialized = this.serializePass(p, now);
        return {
          ...serialized,
          businessName: biz?.name || 'Hotel Partner',
          businessCategory: biz?.category || 'HOTEL',
          logoUrl: null,
          qrPayload: `heylane:vip-pass:${p.passNumber}`,
          nonTransferableNote: 'Non-transferable · Original holder OTP/ID verified at desk',
        };
      }),
      progress,
    };
  }

  private serializeConfig(cfg: {
    id: string;
    businessId: string;
    enabled: boolean;
    passName: string;
    minSpendThreshold: Prisma.Decimal;
    validityDays: number;
    discountType: string;
    discountValue: Prisma.Decimal;
    maxDiscountPerVisit: Prisma.Decimal | null;
    minBillAmount: Prisma.Decimal;
    maxVisitsPerPass: number | null;
    requireOtpVerification: boolean;
    requireIdMatch: boolean;
    termsText: string;
    updatedAt: Date;
  }) {
    return {
      id: cfg.id,
      businessId: cfg.businessId,
      enabled: cfg.enabled,
      passName: cfg.passName,
      minSpendThreshold: Number(cfg.minSpendThreshold),
      validityDays: cfg.validityDays,
      discountType: cfg.discountType,
      discountValue: Number(cfg.discountValue),
      maxDiscountPerVisit: cfg.maxDiscountPerVisit ? Number(cfg.maxDiscountPerVisit) : null,
      minBillAmount: Number(cfg.minBillAmount),
      maxVisitsPerPass: cfg.maxVisitsPerPass,
      requireOtpVerification: cfg.requireOtpVerification,
      requireIdMatch: cfg.requireIdMatch,
      termsText: cfg.termsText,
      updatedAt: cfg.updatedAt,
    };
  }

  private serializePass(
    pass: {
      id: string;
      businessId: string;
      customerId: string;
      passNumber: string;
      passName: string;
      status: string;
      holderName: string;
      holderPhone: string | null;
      holderEmail: string | null;
      qualifyingSpend: Prisma.Decimal;
      unlockedAt: Date;
      validFrom: Date;
      validUntil: Date;
      discountType: string;
      discountValue: Prisma.Decimal;
      maxDiscountPerVisit: Prisma.Decimal | null;
      minBillAmount: Prisma.Decimal;
      maxVisits: number | null;
      visitsUsed: number;
      lastUsedAt: Date | null;
      revokedReason: string | null;
    },
    now: Date,
  ) {
    const state = evaluateVipPassState(pass, now);
    return {
      id: pass.id,
      businessId: pass.businessId,
      customerId: pass.customerId,
      passNumber: pass.passNumber,
      passName: pass.passName,
      status: pass.status,
      effectiveStatus: state.effectiveStatus,
      usable: state.usable,
      holderName: pass.holderName,
      holderPhone: pass.holderPhone,
      holderEmail: pass.holderEmail,
      qualifyingSpend: Number(pass.qualifyingSpend),
      unlockedAt: pass.unlockedAt,
      validFrom: pass.validFrom,
      validUntil: pass.validUntil,
      discountType: pass.discountType,
      discountValue: Number(pass.discountValue),
      maxDiscountPerVisit: pass.maxDiscountPerVisit ? Number(pass.maxDiscountPerVisit) : null,
      minBillAmount: Number(pass.minBillAmount),
      maxVisits: pass.maxVisits,
      visitsUsed: pass.visitsUsed,
      remainingVisits: state.remainingVisits,
      lastUsedAt: pass.lastUsedAt,
      revokedReason: pass.revokedReason,
    };
  }
}
