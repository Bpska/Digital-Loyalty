


import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsNotEmpty, IsNumber, IsObject, IsOptional, IsString, IsUUID, Length, Matches, Max, MaxLength, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';

export class BulkHotelRoomRateItemDto {
  @ApiProperty() @IsUUID() roomTypeId!: string;
  @ApiProperty() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(9999999999.99) baseRate!: number;
  @ApiProperty() @IsNumber() @Min(0) expectedBaseRate!: number;
}

export class BulkHotelRoomRatesDto {
  @ApiProperty({ type: [BulkHotelRoomRateItemDto] })
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(100) @ValidateNested({ each: true }) @Type(() => BulkHotelRoomRateItemDto)
  items!: BulkHotelRoomRateItemDto[];
}

export class UpdateHotelAvailabilityDto {
  @ApiProperty() @IsBoolean() manualRoomsFull!: boolean;
}

export class UpdateStorefrontProfileDto {
  @ApiPropertyOptional() @IsOptional() @IsString() coverImage?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() tagline?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() railwayDistanceKm?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() busStandDistanceKm?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() airportDistanceKm?: number;
  @ApiPropertyOptional() @IsOptional() @IsString() arrivalInstructions?: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() completenessScore?: number;
}

export class CreateMediaAssetDto {
  @ApiProperty() @IsString() url!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomTypeId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() caption?: string;
  @ApiPropertyOptional({ default: 'Exterior' }) @IsOptional() @IsString() tag?: string;
  @ApiPropertyOptional({ default: 0 }) @IsOptional() @IsInt() sortOrder?: number;
  @ApiPropertyOptional({ default: false }) @IsOptional() @IsBoolean() isCover?: boolean;
}

export class UploadMediaDto {
  @ApiProperty() @IsString() dataUrl!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() filename?: string;
}

export class CreatePromotionOfferDto {
  @ApiPropertyOptional() @IsOptional() @IsString() code?: string;
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(240) announcement?: string;
  @ApiProperty({ enum: ['PERCENTAGE', 'FLAT', 'PERCENT', 'FIXED'] }) @IsString() discountType!: string;
  @ApiProperty() @IsNumber() discountValue!: number;
  @ApiPropertyOptional({ default: 0 }) @IsOptional() @IsNumber() minBookingValue?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() minNights?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() advanceDays?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() validFrom?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() validTo?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() isStackable?: boolean;
  @ApiPropertyOptional({ default: 'ALL' }) @IsOptional() @IsString() offerType?: string; // LAST_MINUTE, EARLY_BIRD, LONG_STAY, PROMO_CODE
  @ApiPropertyOptional() @IsOptional() @IsArray() roomTypeIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsInt() usageLimit?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isActive?: boolean;
}

export class EffectiveRatePreviewDto {
  @ApiProperty() @IsString() roomTypeId!: string;
  @ApiProperty() @IsNumber() baseTariff!: number;
  @ApiProperty() @IsNumber() discountValue!: number;
  @ApiProperty() @IsString() discountType!: 'PERCENTAGE' | 'FLAT';
  @ApiProperty() @IsNumber() floorRate!: number;
}

export class UpdateExtraPaxConfigDto {
  @ApiProperty() @IsString() roomTypeId!: string;
  @ApiPropertyOptional({ default: 2 }) @IsOptional() @IsInt() baseOccupancy?: number;
  @ApiPropertyOptional({ default: 3 }) @IsOptional() @IsInt() maxOccupancy?: number;
  @ApiPropertyOptional({ default: 5 }) @IsOptional() @IsInt() freeChildAgeCutoff?: number;
  @ApiPropertyOptional({ default: 500 }) @IsOptional() @IsNumber() extraAdultCharge?: number;
  @ApiPropertyOptional({ default: 300 }) @IsOptional() @IsNumber() extraMattressCharge?: number;
  @ApiPropertyOptional({ default: 400 }) @IsOptional() @IsNumber() earlyCheckInFee?: number;
  @ApiPropertyOptional({ default: 400 }) @IsOptional() @IsNumber() lateCheckOutFee?: number;
  @ApiPropertyOptional({ default: 'FLAT' }) @IsOptional() @IsString() feeType?: string;
}

export class HourlyStayTierDto {
  @ApiProperty({ enum: [3, 6, 12] }) @Type(() => Number) @IsInt() @IsIn([3, 6, 12]) packHours!: number;
  @ApiProperty() @IsBoolean() enabled!: boolean;
  @ApiProperty({ default: 999 }) @Type(() => Number) @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(99999999.99) tariffRate!: number;
}

export class UpdateHourlyStayConfigDto {
  @ApiPropertyOptional() @IsOptional() @IsBoolean() enabled?: boolean;
  @ApiPropertyOptional({ default: 3, enum: [3, 6, 12] }) @IsOptional() @Type(() => Number) @IsInt() @IsIn([3, 6, 12]) packHours?: number;
  @ApiPropertyOptional({ default: '08:00' }) @IsOptional() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) checkInWindowStart?: string;
  @ApiPropertyOptional({ default: '20:00' }) @IsOptional() @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/) checkInWindowEnd?: string;
  @ApiPropertyOptional({ default: 30 }) @IsOptional() @IsInt() @Min(0) @Max(1440) turnaroundBufferMin?: number;
  @ApiPropertyOptional({ default: 999 }) @IsOptional() @IsNumber({ maxDecimalPlaces: 2 }) @Min(0.01) @Max(99999999.99) tariffRate?: number;
  @ApiPropertyOptional({ type: [HourlyStayTierDto] }) @IsOptional() @IsArray() @ArrayMaxSize(3) @ValidateNested({ each: true }) @Type(() => HourlyStayTierDto) tiers?: HourlyStayTierDto[];
}

export class UpdateStopSellDto {
  @ApiPropertyOptional() @IsOptional() @IsString() roomTypeId?: string;
  @ApiProperty() @IsBoolean() stopSell!: boolean;
  @ApiProperty() @IsDateString() startDate!: string;
  @ApiProperty() @IsDateString() endDate!: string;
}

export class UpdateRestrictionsMatrixDto {
  @ApiPropertyOptional() @IsOptional() @IsString() roomTypeId?: string;
  @ApiProperty() @IsDateString() startDate!: string;
  @ApiProperty() @IsDateString() endDate!: string;
  @ApiPropertyOptional() @IsOptional() @IsInt() minLos?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() maxLos?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() closedToArrival?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() closedToDeparture?: boolean;
}

export class UpdateKycStatusDto {
  @ApiProperty({ enum: ['APPROVED', 'REUPLOAD_REQUESTED', 'PENDING'] }) @IsString() status!: 'APPROVED' | 'REUPLOAD_REQUESTED' | 'PENDING';
  @ApiPropertyOptional() @IsOptional() @IsString() rejectionReason?: string;
}

export class SaveDigitalGrcDto {
  @ApiPropertyOptional() @IsOptional() @IsString() bookingId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() bookingNumber?: string;
  @ApiProperty() @IsString() guestName!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() guestPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() guestEmail?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() arrivedFrom?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() goingTo?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() vehicleNumber?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() emergencyContact?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() emergencyPhone?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() signatureData?: string;
}

export class SendInboxMessageDto {
  @ApiProperty() @IsString() threadId!: string;
  @ApiProperty() @IsString() message!: string;
  @ApiPropertyOptional({ default: false }) @IsOptional() @IsBoolean() isAutoReply?: boolean;
}

export class ReplyReviewDto {
  @ApiProperty() @IsString() reply!: string;
}

export class ReportReviewDto {
  @ApiProperty() @IsString() reason!: string;
}

export class MarkNoShowDto {
  @ApiProperty() @IsString() bookingId!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class CreateDamageClaimDto {
  @ApiProperty() @IsString() bookingId!: string;
  @ApiProperty() @IsNumber() amount!: number;
  @ApiProperty() @IsString() description!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() photoUrls?: string;
  @ApiPropertyOptional({ default: false }) @IsOptional() @IsBoolean() postToFolio?: boolean;
}

export class ExecuteNightAuditDto {
  @ApiProperty() @IsDateString() businessDate!: string;
  @ApiPropertyOptional({ default: false }) @IsOptional() @IsBoolean() rollOverOverdue?: boolean;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() postNightlyTariff?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsString() notes?: string;
}

export class SubmitShiftHandoverDto {
  @ApiProperty({ default: 'Morning' }) @IsString() shiftName!: string;
  @ApiProperty() @IsNumber() openingCash!: number;
  @ApiProperty() @IsNumber() cashCollected!: number;
  @ApiProperty() @IsNumber() upiCollected!: number;
  @ApiProperty() @IsNumber() cardCollected!: number;
  @ApiProperty() @IsNumber() pettyCashSpent!: number;
  @ApiProperty() @IsNumber() actualCash!: number;
  @ApiPropertyOptional() @IsOptional() @IsString() varianceReason?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() handoverNotes?: string;
}

export class CreatePropertyExpenseDto {
  @ApiProperty({ default: 'UTILITIES' }) @IsString() @IsNotEmpty() @MaxLength(60) category!: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(160) title!: string;
  @ApiProperty() @IsNumber() @Min(0.01) @Max(100000000) amount!: number;
  @ApiProperty({ default: 'CASH' }) @IsString() @IsNotEmpty() @MaxLength(40) paymentMethod!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(120) vendorName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(512) receiptUrl?: string;
  @ApiProperty() @IsDateString() expenseDate!: string;
}

export class CreateMaintenanceTicketDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(20) roomNumber!: string;
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(1000) issueDescription!: string;
  @ApiPropertyOptional({ default: 'MEDIUM' }) @IsOptional() @IsIn(['LOW', 'MEDIUM', 'HIGH', 'EMERGENCY']) severity?: string;
  @ApiPropertyOptional({ default: false }) @IsOptional() @IsBoolean() isOutOfOrder?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsDateString() oooStartDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() oooEndDate?: string;
}

export class UpdateMaintenanceTicketDto {
  @ApiPropertyOptional() @IsOptional() @IsIn(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']) status?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isOutOfOrder?: boolean;
}

export class CreateLostFoundItemDto {
  @ApiProperty() @IsString() roomNumber!: string;
  @ApiProperty() @IsString() itemName!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() locationFound?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() foundBy?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() guestName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() guestPhone?: string;
}

export class UpdateRolePermissionsDto {
  @ApiProperty() @IsString() roleName!: string;
  @ApiProperty() @IsArray() permissions!: string[];
}

export class CreateSeasonalPricingDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(160) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomTypeId?: string;
  @ApiPropertyOptional({ type: [String] }) @IsOptional() @IsArray() roomTypeIds?: string[];
  @ApiProperty() @IsDateString() startDate!: string;
  @ApiProperty() @IsDateString() endDate!: string;
  @ApiPropertyOptional({ default: 'PERCENT_INCREASE' }) @IsOptional() @IsIn(['FIXED_PRICE', 'FIXED_AMOUNT', 'PERCENT_INCREASE', 'MULTIPLIER']) adjustmentType?: string;
  @ApiProperty() @IsNumber() @Min(0.01) @Max(10000000) adjustmentValue!: number;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @IsInt() @Min(1) @Max(365) minStayDays?: number;
}

export class CreateDynamicPricingRuleDto {
  @ApiProperty() @IsString() name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomTypeId?: string;
  @ApiProperty({ default: 0 }) @IsInt() minOccupancyPct!: number;
  @ApiProperty({ default: 100 }) @IsInt() maxOccupancyPct!: number;
  @ApiPropertyOptional({ default: 'PERCENT_INCREASE' }) @IsOptional() @IsString() adjustmentType?: string;
  @ApiProperty() @IsNumber() adjustmentValue!: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() minAllowedPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsNumber() maxAllowedPrice?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() startDate?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() endDate?: string;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @IsInt() priority?: number;
}

export class CreatePackageDto {
  @ApiProperty() @IsString() @IsNotEmpty() @MaxLength(160) name!: string;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(2000) description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() roomTypeId?: string;
  @ApiProperty() @IsNumber() @Min(0.01) @Max(10000000) price!: number;
  @ApiPropertyOptional({ default: 1 }) @IsOptional() @IsInt() @Min(1) @Max(365) durationNights?: number;
  @ApiPropertyOptional({ default: [] }) @IsOptional() @IsArray() includedServices?: string[];
  @ApiPropertyOptional() @IsOptional() @IsDateString() validFrom?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() validTo?: string;
  @ApiPropertyOptional({ default: true }) @IsOptional() @IsBoolean() isActive?: boolean;
}

