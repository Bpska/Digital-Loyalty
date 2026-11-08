import { HttpStatus, Injectable, NotImplementedException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { v7 as uuidv7 } from 'uuid';
import { DomainException } from '../../common/errors/domain.exception';
import { ErrorCode } from '../../common/errors/error-codes';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import { dateOnly, datesInRange } from './hotel-ari.rules';
import type {
  CreateDamageClaimDto,
  CreateLostFoundItemDto,
  CreateMaintenanceTicketDto,
  CreateMediaAssetDto,
  CreatePromotionOfferDto,
  CreatePropertyExpenseDto,
  EffectiveRatePreviewDto,
  ExecuteNightAuditDto,
  MarkNoShowDto,
  ReplyReviewDto,
  ReportReviewDto,
  SaveDigitalGrcDto,
  SendInboxMessageDto,
  SubmitShiftHandoverDto,
  UpdateExtraPaxConfigDto,
  UpdateHourlyStayConfigDto,
  UpdateKycStatusDto,
  UpdateMaintenanceTicketDto,
  UpdateRestrictionsMatrixDto,
  UpdateRolePermissionsDto,
  UpdateStopSellDto,
  UpdateStorefrontProfileDto,
} from './dto/hotel-extranet.dto';

@Injectable()
export class HotelExtranetService {
  constructor(private readonly db: TenantPrismaService) {}

  private async getActivePropertyId(tx: any, businessId: string, propertyId?: string): Promise<string> {
    const prop = await tx.hotelProperty.findFirst({ where: { businessId, ...(propertyId ? { id: propertyId } : {}) } });
    if (!prop) {
      throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Property not found for business', HttpStatus.NOT_FOUND);
    }
    return prop.id;
  }

  // ── M8 STOREFRONT ───────────────────────────────────────────────
  async getStorefront(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const [property, profile, media] = await Promise.all([
        tx.hotelProperty.findUnique({ where: { id: propId } }),
        tx.propertyStorefrontProfile.findUnique({ where: { propertyId: propId } }),
        tx.propertyMediaAsset.findMany({ where: { propertyId: propId }, orderBy: { sortOrder: 'asc' } }),
      ]);

      const checks = {
        hasPhotos: media.length >= 5,
        hasExteriorPhoto: media.some((m: any) => m.tag === 'Exterior'),
        hasCoverImage: Boolean(profile?.coverImage || media.some((m: any) => m.isCover)),
        hasDescription: Boolean(property?.description && property.description.length > 50),
        hasLocation: Boolean(property?.latitude && property?.longitude),
        hasDistances: Boolean(profile?.railwayDistanceKm || profile?.airportDistanceKm),
        hasHouseRules: Boolean(property?.houseRules),
      };
      const totalChecks = Object.keys(checks).length;
      const passedChecks = Object.values(checks).filter(Boolean).length;
      const calculatedScore = Math.round((passedChecks / totalChecks) * 100);

      return {
        property,
        profile: profile || {
          completenessScore: calculatedScore,
          railwayDistanceKm: 2.5,
          busStandDistanceKm: 1.2,
          airportDistanceKm: 62.0,
          arrivalInstructions: 'Take VIP Road from Railway Station, landmark opposite Grand Avenue.',
        },
        media,
        completeness: {
          score: profile?.completenessScore ?? calculatedScore,
          checklist: checks,
        },
      };
    });
  }

  async updateStorefrontProfile(businessId: string, propertyId: string | undefined, dto: UpdateStorefrontProfileDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.propertyStorefrontProfile.upsert({
        where: { propertyId: propId },
        create: {
          id: uuidv7(),
          propertyId: propId,
          coverImage: dto.coverImage ?? null,
          tagline: dto.tagline ?? null,
          description: dto.description ?? null,
          railwayDistanceKm: dto.railwayDistanceKm ?? null,
          busStandDistanceKm: dto.busStandDistanceKm ?? null,
          airportDistanceKm: dto.airportDistanceKm ?? null,
          arrivalInstructions: dto.arrivalInstructions ?? null,
          completenessScore: dto.completenessScore ?? 65,
        },
        update: {
          coverImage: dto.coverImage ?? null,
          tagline: dto.tagline ?? null,
          description: dto.description ?? null,
          railwayDistanceKm: dto.railwayDistanceKm ?? null,
          busStandDistanceKm: dto.busStandDistanceKm ?? null,
          airportDistanceKm: dto.airportDistanceKm ?? null,
          arrivalInstructions: dto.arrivalInstructions ?? null,
          completenessScore: dto.completenessScore ?? 65,
        },
      });
    });
  }

  async addMediaAsset(businessId: string, propertyId: string | undefined, dto: CreateMediaAssetDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.propertyMediaAsset.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          url: dto.url,
          roomTypeId: dto.roomTypeId ?? null,
          caption: dto.caption ?? null,
          tag: dto.tag ?? 'Exterior',
          sortOrder: dto.sortOrder ?? 0,
          isCover: dto.isCover ?? false,
        },
      });
    });
  }

  async deleteMediaAsset(businessId: string, id: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const asset = await tx.propertyMediaAsset.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!asset) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Media asset not found', HttpStatus.NOT_FOUND);
      return tx.propertyMediaAsset.delete({ where: { id } });
    });
  }

  // ── M9 OFFERS & PROMOTIONS ──────────────────────────────────────
  async getPromotions(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelPromotion.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async createPromotion(businessId: string, propertyId: string | undefined, dto: CreatePromotionOfferDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelPromotion.create({
        data: {
          id: uuidv7(),
          businessId,
          propertyId: propId,
          name: dto.name,
          type: (dto.discountType === 'PERCENTAGE' ? 'PERCENT' : 'FIXED') as any,
          value: dto.discountValue,
          stayFrom: dto.validFrom ? new Date(dto.validFrom) : new Date(),
          stayTo: dto.validTo ? new Date(dto.validTo) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          bookingFrom: new Date(),
          bookingTo: dto.validTo ? new Date(dto.validTo) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
          minNights: dto.minNights ?? 1,
        },
      });
    });
  }

  async previewEffectiveRate(businessId: string, dto: EffectiveRatePreviewDto) {
    const discount = dto.discountType === 'PERCENTAGE'
      ? (dto.baseTariff * dto.discountValue) / 100
      : dto.discountValue;
    const effectiveRate = Math.max(0, dto.baseTariff - discount);
    const isValid = effectiveRate >= dto.floorRate;

    return {
      baseTariff: dto.baseTariff,
      discountAmount: discount,
      effectiveRate,
      floorRate: dto.floorRate,
      isValid,
      message: isValid
        ? 'Effective rate is above the room floor rate limit.'
        : `Cannot apply: effective rate ₹${effectiveRate} drops below minimum floor rate ₹${dto.floorRate}.`,
    };
  }

  // ── M10 EXTRA GUESTS & ADD-ONS ──────────────────────────────────
  async getExtraPaxConfigs(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const [configs, roomTypes, hourly] = await Promise.all([
        tx.hotelExtraPaxConfig.findMany({ where: { propertyId: propId } }),
        tx.hotelRoomType.findMany({ where: { propertyId: propId } }),
        tx.hotelHourlyStayConfig.findFirst({ where: { propertyId: propId } }),
      ]);
      return { configs, roomTypes, hourlyStayConfig: hourly };
    });
  }

  async updateExtraPaxConfig(businessId: string, propertyId: string | undefined, dto: UpdateExtraPaxConfigDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelExtraPaxConfig.upsert({
        where: {
          propertyId_roomTypeId: {
            propertyId: propId,
            roomTypeId: dto.roomTypeId,
          },
        },
        create: {
          id: uuidv7(),
          propertyId: propId,
          roomTypeId: dto.roomTypeId,
          baseOccupancy: dto.baseOccupancy ?? 2,
          maxOccupancy: dto.maxOccupancy ?? 3,
          freeChildAgeCutoff: dto.freeChildAgeCutoff ?? 5,
          extraAdultCharge: dto.extraAdultCharge ?? 500,
          extraMattressCharge: dto.extraMattressCharge ?? 300,
          earlyCheckInFee: dto.earlyCheckInFee ?? 400,
          lateCheckOutFee: dto.lateCheckOutFee ?? 400,
          feeType: dto.feeType ?? 'FLAT',
        },
        update: {
          baseOccupancy: dto.baseOccupancy ?? 2,
          maxOccupancy: dto.maxOccupancy ?? 3,
          freeChildAgeCutoff: dto.freeChildAgeCutoff ?? 5,
          extraAdultCharge: dto.extraAdultCharge ?? 500,
          extraMattressCharge: dto.extraMattressCharge ?? 300,
          earlyCheckInFee: dto.earlyCheckInFee ?? 400,
          lateCheckOutFee: dto.lateCheckOutFee ?? 400,
          feeType: dto.feeType ?? 'FLAT',
        },
      });
    });
  }

  async updateHourlyStayConfig(businessId: string, propertyId: string | undefined, dto: UpdateHourlyStayConfigDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const existing = await tx.hotelHourlyStayConfig.findFirst({ where: { propertyId: propId } });
      if (existing) {
        return tx.hotelHourlyStayConfig.update({
          where: { id: existing.id },
          data: {
            enabled: dto.enabled,
            packHours: dto.packHours ?? 3,
            checkInWindowStart: dto.checkInWindowStart ?? '08:00',
            checkInWindowEnd: dto.checkInWindowEnd ?? '20:00',
            turnaroundBufferMin: dto.turnaroundBufferMin ?? 30,
            tariffRate: dto.tariffRate ?? 999,
          },
        });
      }
      return tx.hotelHourlyStayConfig.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          enabled: dto.enabled,
          packHours: dto.packHours ?? 3,
          checkInWindowStart: dto.checkInWindowStart ?? '08:00',
          checkInWindowEnd: dto.checkInWindowEnd ?? '20:00',
          turnaroundBufferMin: dto.turnaroundBufferMin ?? 30,
          tariffRate: dto.tariffRate ?? 999,
        },
      });
    });
  }

  // ── M11 RESTRICTIONS & STOP-SELL ────────────────────────────────
  async getRestrictions(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelRestrictionDay.findMany({
        where: { businessId, propertyId: propId },
        orderBy: { date: 'asc' },
      });
    });
  }

  async updateStopSell(businessId: string, propertyId: string | undefined, dto: UpdateStopSellDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const days = datesInRange(dto.startDate, dto.endDate);
      const roomTypes = await tx.hotelRoomType.findMany({
        where: { propertyId: propId, isActive: true, ...(dto.roomTypeId ? { id: dto.roomTypeId } : {}) },
        select: { id: true },
      });
      if (!roomTypes.length || (dto.roomTypeId && roomTypes[0]?.id !== dto.roomTypeId)) {
        throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Room type not found', HttpStatus.NOT_FOUND);
      }
      const roomTypeIds = roomTypes.map((room) => room.id);
      const where = { businessId, propertyId: propId, roomTypeId: { in: roomTypeIds }, date: { in: days } };
      const inventory = await tx.hotelInventoryDay.findMany({ where, select: { id: true } });
      if (inventory.length !== roomTypeIds.length * days.length) {
        throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Generate hotel availability before applying Stop Sell', HttpStatus.CONFLICT);
      }
      const updated = await tx.hotelInventoryDay.updateMany({ where, data: { stopSell: dto.stopSell, version: { increment: 1 } } });
      await tx.hotelRestrictionDay.updateMany({ where, data: { stopSell: dto.stopSell, version: { increment: 1 } } });
      await tx.outboxEvent.create({ data: {
        id: uuidv7(), businessId, eventType: 'inventory.changed', aggregateId: propId,
        payload: { propertyId: propId, from: dateOnly(dto.startDate).toISOString(), to: dateOnly(dto.endDate).toISOString(), roomTypeIds },
      } });
      return { count: updated.count, stopSell: dto.stopSell };
    });
  }

  // ── M12 PAYOUTS & COMMISSIONS ───────────────────────────────────
  async getPayoutLedger(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);

      // Auto-sync any completed or confirmed bookings into ledger rows if missing
      const bookings = await tx.hotelBooking.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      });

      let ledgers = await tx.hotelPayoutLedger.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });

      const existingBookingIds = new Set(ledgers.map((l: any) => l.bookingId).filter(Boolean));
      const missingBookings = bookings.filter((b: any) => !existingBookingIds.has(b.id));

      if (missingBookings.length > 0) {
        for (const b of missingBookings) {
          const gross = Number(b.grandTotal || b.roomTotal || 0);
          const disc = Number(b.discountTotal || 0);
          const commRate = 15;
          const commVal = Math.round((gross * commRate) / 100);
          const commGst = Math.round(commVal * 0.18);
          const tds = Math.round(gross * 0.01);
          const net = b.paymentMode === 'PAY_AT_HOTEL' ? -(commVal + commGst) : gross - (commVal + commGst + tds);

          await tx.hotelPayoutLedger.create({
            data: {
              id: uuidv7(),
              propertyId: propId,
              bookingId: b.id,
              bookingNumber: b.bookingNumber,
              guestName: b.guestName,
              paymentMode: b.paymentMode === 'PAY_AT_HOTEL' ? 'PAY_AT_HOTEL' : 'APP_PREPAID',
              grossAmount: new Prisma.Decimal(gross),
              discountAmount: new Prisma.Decimal(disc),
              commissionRate: new Prisma.Decimal(commRate),
              commissionGst: new Prisma.Decimal(commGst),
              taxDeduction: new Prisma.Decimal(tds),
              netPayable: new Prisma.Decimal(net),
              runningBalance: new Prisma.Decimal(net),
              status: b.status === 'CONFIRMED' || b.status === 'CHECKED_IN' || b.status === 'CHECKED_OUT' || b.status === 'CLOSED' ? 'PENDING' : 'CANCELLED',
            },
          });
        }

        ledgers = await tx.hotelPayoutLedger.findMany({
          where: { propertyId: propId },
          orderBy: { createdAt: 'desc' },
        });
      }

      const batches = await tx.hotelPayoutSettlementBatch.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });

      const pendingSettlement = ledgers.reduce((acc: number, cur: any) => {
        return cur.status === 'PENDING' ? acc + Number(cur.netPayable || 0) : acc;
      }, 0);

      const settledThisMonth = ledgers
        .filter((l: any) => l.status === 'SETTLED')
        .reduce((acc: number, cur: any) => acc + Number(cur.netPayable || 0), 0);

      const commissionRetained = ledgers
        .reduce((acc: number, cur: any) => {
          const gross = Number(cur.grossAmount || 0);
          const rate = Number(cur.commissionRate || 15);
          return acc + Math.round((gross * rate) / 100);
        }, 0);

      const platformGstPaid = ledgers
        .reduce((acc: number, cur: any) => acc + Number(cur.commissionGst || 0), 0);

      return {
        ledgers,
        batches,
        walletSummary: {
          pendingSettlement,
          settledThisMonth,
          commissionRetained,
          platformGstPaid,
        },
      };
    });
  }

  // ── M13 e-KYC & POLICE REGISTER ────────────────────────────────
  async getKycQueue(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelGuestKycRecord.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async updateKycStatus(businessId: string, id: string, dto: UpdateKycStatusDto, actorName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const record = await tx.hotelGuestKycRecord.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!record) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'KYC record not found', HttpStatus.NOT_FOUND);
      return tx.hotelGuestKycRecord.update({
        where: { id },
        data: {
          status: dto.status,
          rejectionReason: dto.rejectionReason ?? null,
          verifiedAt: dto.status === 'APPROVED' ? new Date() : null,
          verifiedBy: actorName,
        },
      });
    });
  }

  async getDigitalGrc(businessId: string, bookingId: string) {
    return this.db.forTenant(businessId, async (tx) => {
      return tx.hotelDigitalGrcRecord.findFirst({
        where: { bookingId, property: { businessId } },
      });
    });
  }

  async saveDigitalGrc(businessId: string, propertyId: string | undefined, dto: SaveDigitalGrcDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      if (dto.bookingId) {
        const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true } });
        if (!booking) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', HttpStatus.NOT_FOUND);
      }
      return tx.hotelDigitalGrcRecord.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          bookingId: dto.bookingId ?? null,
          bookingNumber: dto.bookingNumber ?? null,
          guestName: dto.guestName,
          guestPhone: dto.guestPhone ?? null,
          guestEmail: dto.guestEmail ?? null,
          arrivedFrom: dto.arrivedFrom ?? null,
          goingTo: dto.goingTo ?? null,
          vehicleNumber: dto.vehicleNumber ?? null,
          emergencyContact: dto.emergencyContact ?? null,
          emergencyPhone: dto.emergencyPhone ?? null,
          signatureData: dto.signatureData ?? null,
        },
      });
    });
  }

  async getPoliceRegister(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelBooking.findMany({
        where: { propertyId: propId },
        include: { rooms: { include: { assignment: { include: { room: true } } } } },
        orderBy: { checkIn: 'desc' },
      });
    });
  }

  // ── M14 INBOX & CHAT ────────────────────────────────────────────
  async getInboxThreads(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelInboxThread.findMany({
        where: { propertyId: propId },
        include: { messages: { orderBy: { createdAt: 'asc' } } },
        orderBy: { updatedAt: 'desc' },
      });
    });
  }

  async sendInboxMessage(businessId: string, dto: SendInboxMessageDto, senderName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const thread = await tx.hotelInboxThread.findFirst({ where: { id: dto.threadId, property: { businessId } }, select: { id: true } });
      if (!thread) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Inbox thread not found', HttpStatus.NOT_FOUND);
      const msg = await tx.hotelInboxMessage.create({
        data: {
          id: uuidv7(),
          threadId: dto.threadId,
          senderType: 'HOTEL',
          senderName,
          message: dto.message,
          isAutoReply: dto.isAutoReply ?? false,
        },
      });

      await tx.hotelInboxThread.update({
        where: { id: dto.threadId },
        data: {
          lastMessage: dto.message.slice(0, 500),
          updatedAt: new Date(),
        },
      });

      return msg;
    });
  }

  // ── M15 REVIEWS ─────────────────────────────────────────────────
  async getReviews(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelPropertyReview.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async replyReview(businessId: string, id: string, dto: ReplyReviewDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const review = await tx.hotelPropertyReview.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!review) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Review not found', HttpStatus.NOT_FOUND);
      return tx.hotelPropertyReview.update({
        where: { id },
        data: {
          reply: dto.reply,
          repliedAt: new Date(),
        },
      });
    });
  }

  async reportReview(businessId: string, id: string, dto: ReportReviewDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const review = await tx.hotelPropertyReview.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!review) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Review not found', HttpStatus.NOT_FOUND);
      return tx.hotelPropertyReview.update({
        where: { id },
        data: {
          isReported: true,
          reportReason: dto.reason,
        },
      });
    });
  }

  // ── M16 DISPUTES & CLAIMS ───────────────────────────────────────
  async getDisputes(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelBookingDisputeClaim.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async markNoShow(businessId: string, propertyId: string | undefined, dto: MarkNoShowDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true, status: true } });
      if (!booking) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', HttpStatus.NOT_FOUND);
      if (booking.status !== 'CONFIRMED') throw new DomainException(ErrorCode.VALIDATION_FAILED, 'Only confirmed bookings can be marked no-show', HttpStatus.CONFLICT);
      await tx.hotelBooking.update({ where: { id: booking.id }, data: { status: 'NO_SHOW' } });
      const claim = await tx.hotelBookingDisputeClaim.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          bookingId: dto.bookingId,
          type: 'NO_SHOW',
          status: 'RESOLVED',
          description: dto.notes ?? 'Guest did not arrive past 23:00 cutoff window.',
          resolvedAt: new Date(),
        },
      });

      return claim;
    });
  }

  async createDamageClaim(businessId: string, propertyId: string | undefined, dto: CreateDamageClaimDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const booking = await tx.hotelBooking.findFirst({ where: { id: dto.bookingId, businessId, propertyId: propId }, select: { id: true } });
      if (!booking) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Booking not found', HttpStatus.NOT_FOUND);
      return tx.hotelBookingDisputeClaim.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          bookingId: dto.bookingId,
          type: 'DAMAGE_CLAIM',
          status: 'OPEN',
          amount: dto.amount,
          description: dto.description,
          photoUrls: dto.photoUrls ?? null,
          postedToFolio: dto.postToFolio ?? false,
        },
      });
    });
  }

  // ── M17 OPERATIONS & RBAC ───────────────────────────────────────
  async executeNightAudit(_businessId: string, _propertyId: string | undefined, _dto: ExecuteNightAuditDto, _userId: string) {
    throw new NotImplementedException('Night audit is unavailable until booking and folio totals are reconciled.');
  }

  async getNightAuditLogs(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelNightAuditLog.findMany({
        where: { propertyId: propId },
        orderBy: { businessDate: 'desc' },
      });
    });
  }

  async submitShiftHandover(businessId: string, propertyId: string | undefined, dto: SubmitShiftHandoverDto, userName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      const expected = dto.openingCash + dto.cashCollected - dto.pettyCashSpent;
      const variance = dto.actualCash - expected;

      return tx.hotelShiftHandoverLog.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          shiftName: dto.shiftName,
          openedBy: userName,
          openingCash: dto.openingCash,
          cashCollected: dto.cashCollected,
          upiCollected: dto.upiCollected,
          cardCollected: dto.cardCollected,
          pettyCashSpent: dto.pettyCashSpent,
          expectedCash: expected,
          actualCash: dto.actualCash,
          variance,
          varianceReason: dto.varianceReason ?? null,
          handoverNotes: dto.handoverNotes ?? null,
          signedOff: true,
        },
      });
    });
  }

  async getExpenses(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelPropertyExpense.findMany({
        where: { propertyId: propId },
        orderBy: { expenseDate: 'desc' },
      });
    });
  }

  async createExpense(businessId: string, propertyId: string | undefined, dto: CreatePropertyExpenseDto, userName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelPropertyExpense.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          category: dto.category,
          title: dto.title,
          amount: dto.amount,
          paymentMethod: dto.paymentMethod,
          vendorName: dto.vendorName ?? null,
          receiptUrl: dto.receiptUrl ?? null,
          expenseDate: new Date(dto.expenseDate),
          recordedBy: userName,
        },
      });
    });
  }

  async getMaintenanceTickets(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelRoomMaintenanceTicket.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async createMaintenanceTicket(businessId: string, propertyId: string | undefined, dto: CreateMaintenanceTicketDto, userName: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelRoomMaintenanceTicket.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          roomNumber: dto.roomNumber,
          issueDescription: dto.issueDescription,
          severity: dto.severity ?? 'MEDIUM',
          isOutOfOrder: dto.isOutOfOrder ?? false,
          oooStartDate: dto.oooStartDate ? new Date(dto.oooStartDate) : null,
          oooEndDate: dto.oooEndDate ? new Date(dto.oooEndDate) : null,
          reportedBy: userName,
        },
      });
    });
  }

  async updateMaintenanceTicket(businessId: string, id: string, dto: UpdateMaintenanceTicketDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const ticket = await tx.hotelRoomMaintenanceTicket.findFirst({ where: { id, property: { businessId } }, select: { id: true } });
      if (!ticket) throw new DomainException(ErrorCode.RESOURCE_NOT_FOUND, 'Maintenance ticket not found', HttpStatus.NOT_FOUND);
      const data: any = {};
      if (dto.status !== undefined) {
        data.status = dto.status;
        if (dto.status === 'RESOLVED') {
          data.resolvedAt = new Date();
        }
      }
      if (dto.isOutOfOrder !== undefined) {
        data.isOutOfOrder = dto.isOutOfOrder;
      }
      return tx.hotelRoomMaintenanceTicket.update({
        where: { id },
        data,
      });
    });
  }

  async getLostAndFound(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelLostAndFoundItem.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
      });
    });
  }

  async createLostAndFound(businessId: string, propertyId: string | undefined, dto: CreateLostFoundItemDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelLostAndFoundItem.create({
        data: {
          id: uuidv7(),
          propertyId: propId,
          roomNumber: dto.roomNumber,
          itemName: dto.itemName,
          locationFound: dto.locationFound ?? null,
          foundBy: dto.foundBy ?? null,
          guestName: dto.guestName ?? null,
          guestPhone: dto.guestPhone ?? null,
        },
      });
    });
  }

  async getStaffRoles(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelStaffRolePermission.findMany({
        where: { propertyId: propId },
      });
    });
  }

  async updateStaffRolePermissions(businessId: string, propertyId: string | undefined, dto: UpdateRolePermissionsDto) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelStaffRolePermission.upsert({
        where: {
          propertyId_roleName: {
            propertyId: propId,
            roleName: dto.roleName,
          },
        },
        create: {
          id: uuidv7(),
          propertyId: propId,
          roleName: dto.roleName,
          permissionsJson: dto.permissions,
        },
        update: {
          permissionsJson: dto.permissions,
          updatedAt: new Date(),
        },
      });
    });
  }

  async getAuditLogs(businessId: string, propertyId?: string) {
    return this.db.forTenant(businessId, async (tx) => {
      const propId = await this.getActivePropertyId(tx, businessId, propertyId);
      return tx.hotelSystemAuditLog.findMany({
        where: { propertyId: propId },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
    });
  }
}
