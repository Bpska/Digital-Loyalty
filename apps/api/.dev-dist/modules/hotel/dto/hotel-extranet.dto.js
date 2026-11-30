"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreatePackageDto = exports.CreateDynamicPricingRuleDto = exports.CreateSeasonalPricingDto = exports.UpdateRolePermissionsDto = exports.CreateLostFoundItemDto = exports.UpdateMaintenanceTicketDto = exports.CreateMaintenanceTicketDto = exports.CreatePropertyExpenseDto = exports.SubmitShiftHandoverDto = exports.ExecuteNightAuditDto = exports.CreateDamageClaimDto = exports.MarkNoShowDto = exports.ReportReviewDto = exports.ReplyReviewDto = exports.SendInboxMessageDto = exports.SaveDigitalGrcDto = exports.UpdateKycStatusDto = exports.UpdateRestrictionsMatrixDto = exports.UpdateStopSellDto = exports.UpdateHourlyStayConfigDto = exports.UpdateExtraPaxConfigDto = exports.EffectiveRatePreviewDto = exports.CreatePromotionOfferDto = exports.UploadMediaDto = exports.CreateMediaAssetDto = exports.UpdateStorefrontProfileDto = void 0;
const swagger_1 = require("@nestjs/swagger");
const class_validator_1 = require("class-validator");
class UpdateStorefrontProfileDto {
    coverImage;
    tagline;
    description;
    railwayDistanceKm;
    busStandDistanceKm;
    airportDistanceKm;
    arrivalInstructions;
    completenessScore;
}
exports.UpdateStorefrontProfileDto = UpdateStorefrontProfileDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStorefrontProfileDto.prototype, "coverImage", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStorefrontProfileDto.prototype, "tagline", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStorefrontProfileDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateStorefrontProfileDto.prototype, "railwayDistanceKm", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateStorefrontProfileDto.prototype, "busStandDistanceKm", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateStorefrontProfileDto.prototype, "airportDistanceKm", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStorefrontProfileDto.prototype, "arrivalInstructions", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateStorefrontProfileDto.prototype, "completenessScore", void 0);
class CreateMediaAssetDto {
    url;
    roomTypeId;
    caption;
    tag;
    sortOrder;
    isCover;
}
exports.CreateMediaAssetDto = CreateMediaAssetDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMediaAssetDto.prototype, "url", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMediaAssetDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMediaAssetDto.prototype, "caption", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'Exterior' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMediaAssetDto.prototype, "tag", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 0 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreateMediaAssetDto.prototype, "sortOrder", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateMediaAssetDto.prototype, "isCover", void 0);
class UploadMediaDto {
    dataUrl;
    filename;
}
exports.UploadMediaDto = UploadMediaDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UploadMediaDto.prototype, "dataUrl", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UploadMediaDto.prototype, "filename", void 0);
class CreatePromotionOfferDto {
    code;
    name;
    discountType;
    discountValue;
    minBookingValue;
    minNights;
    advanceDays;
    validFrom;
    validTo;
    isStackable;
    offerType; // LAST_MINUTE, EARLY_BIRD, LONG_STAY, PROMO_CODE
    roomTypeIds;
    usageLimit;
    isActive;
}
exports.CreatePromotionOfferDto = CreatePromotionOfferDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePromotionOfferDto.prototype, "code", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePromotionOfferDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['PERCENTAGE', 'FLAT', 'PERCENT', 'FIXED'] }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePromotionOfferDto.prototype, "discountType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreatePromotionOfferDto.prototype, "discountValue", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 0 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreatePromotionOfferDto.prototype, "minBookingValue", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreatePromotionOfferDto.prototype, "minNights", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreatePromotionOfferDto.prototype, "advanceDays", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePromotionOfferDto.prototype, "validFrom", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePromotionOfferDto.prototype, "validTo", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreatePromotionOfferDto.prototype, "isStackable", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'ALL' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePromotionOfferDto.prototype, "offerType", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreatePromotionOfferDto.prototype, "roomTypeIds", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreatePromotionOfferDto.prototype, "usageLimit", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreatePromotionOfferDto.prototype, "isActive", void 0);
class EffectiveRatePreviewDto {
    roomTypeId;
    baseTariff;
    discountValue;
    discountType;
    floorRate;
}
exports.EffectiveRatePreviewDto = EffectiveRatePreviewDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], EffectiveRatePreviewDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], EffectiveRatePreviewDto.prototype, "baseTariff", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], EffectiveRatePreviewDto.prototype, "discountValue", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], EffectiveRatePreviewDto.prototype, "discountType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], EffectiveRatePreviewDto.prototype, "floorRate", void 0);
class UpdateExtraPaxConfigDto {
    roomTypeId;
    baseOccupancy;
    maxOccupancy;
    freeChildAgeCutoff;
    extraAdultCharge;
    extraMattressCharge;
    earlyCheckInFee;
    lateCheckOutFee;
    feeType;
}
exports.UpdateExtraPaxConfigDto = UpdateExtraPaxConfigDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateExtraPaxConfigDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 2 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateExtraPaxConfigDto.prototype, "baseOccupancy", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 3 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateExtraPaxConfigDto.prototype, "maxOccupancy", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 5 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateExtraPaxConfigDto.prototype, "freeChildAgeCutoff", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 500 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateExtraPaxConfigDto.prototype, "extraAdultCharge", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 300 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateExtraPaxConfigDto.prototype, "extraMattressCharge", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 400 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateExtraPaxConfigDto.prototype, "earlyCheckInFee", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 400 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateExtraPaxConfigDto.prototype, "lateCheckOutFee", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'FLAT' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateExtraPaxConfigDto.prototype, "feeType", void 0);
class UpdateHourlyStayConfigDto {
    enabled;
    packHours;
    checkInWindowStart;
    checkInWindowEnd;
    turnaroundBufferMin;
    tariffRate;
}
exports.UpdateHourlyStayConfigDto = UpdateHourlyStayConfigDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateHourlyStayConfigDto.prototype, "enabled", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 3 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateHourlyStayConfigDto.prototype, "packHours", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: '08:00' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateHourlyStayConfigDto.prototype, "checkInWindowStart", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: '20:00' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateHourlyStayConfigDto.prototype, "checkInWindowEnd", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 30 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateHourlyStayConfigDto.prototype, "turnaroundBufferMin", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 999 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], UpdateHourlyStayConfigDto.prototype, "tariffRate", void 0);
class UpdateStopSellDto {
    roomTypeId;
    stopSell;
    startDate;
    endDate;
}
exports.UpdateStopSellDto = UpdateStopSellDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateStopSellDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateStopSellDto.prototype, "stopSell", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateStopSellDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateStopSellDto.prototype, "endDate", void 0);
class UpdateRestrictionsMatrixDto {
    roomTypeId;
    startDate;
    endDate;
    minLos;
    maxLos;
    closedToArrival;
    closedToDeparture;
}
exports.UpdateRestrictionsMatrixDto = UpdateRestrictionsMatrixDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateRestrictionsMatrixDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateRestrictionsMatrixDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], UpdateRestrictionsMatrixDto.prototype, "endDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateRestrictionsMatrixDto.prototype, "minLos", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], UpdateRestrictionsMatrixDto.prototype, "maxLos", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateRestrictionsMatrixDto.prototype, "closedToArrival", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateRestrictionsMatrixDto.prototype, "closedToDeparture", void 0);
class UpdateKycStatusDto {
    status;
    rejectionReason;
}
exports.UpdateKycStatusDto = UpdateKycStatusDto;
__decorate([
    (0, swagger_1.ApiProperty)({ enum: ['APPROVED', 'REUPLOAD_REQUESTED', 'PENDING'] }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateKycStatusDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateKycStatusDto.prototype, "rejectionReason", void 0);
class SaveDigitalGrcDto {
    bookingId;
    bookingNumber;
    guestName;
    guestPhone;
    guestEmail;
    arrivedFrom;
    goingTo;
    vehicleNumber;
    emergencyContact;
    emergencyPhone;
    signatureData;
}
exports.SaveDigitalGrcDto = SaveDigitalGrcDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "bookingId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "bookingNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "guestName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "guestPhone", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "guestEmail", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "arrivedFrom", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "goingTo", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "vehicleNumber", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "emergencyContact", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "emergencyPhone", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SaveDigitalGrcDto.prototype, "signatureData", void 0);
class SendInboxMessageDto {
    threadId;
    message;
    isAutoReply;
}
exports.SendInboxMessageDto = SendInboxMessageDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SendInboxMessageDto.prototype, "threadId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SendInboxMessageDto.prototype, "message", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], SendInboxMessageDto.prototype, "isAutoReply", void 0);
class ReplyReviewDto {
    reply;
}
exports.ReplyReviewDto = ReplyReviewDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ReplyReviewDto.prototype, "reply", void 0);
class ReportReviewDto {
    reason;
}
exports.ReportReviewDto = ReportReviewDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ReportReviewDto.prototype, "reason", void 0);
class MarkNoShowDto {
    bookingId;
    notes;
}
exports.MarkNoShowDto = MarkNoShowDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MarkNoShowDto.prototype, "bookingId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], MarkNoShowDto.prototype, "notes", void 0);
class CreateDamageClaimDto {
    bookingId;
    amount;
    description;
    photoUrls;
    postToFolio;
}
exports.CreateDamageClaimDto = CreateDamageClaimDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDamageClaimDto.prototype, "bookingId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateDamageClaimDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDamageClaimDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDamageClaimDto.prototype, "photoUrls", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateDamageClaimDto.prototype, "postToFolio", void 0);
class ExecuteNightAuditDto {
    businessDate;
    rollOverOverdue;
    postNightlyTariff;
    notes;
}
exports.ExecuteNightAuditDto = ExecuteNightAuditDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], ExecuteNightAuditDto.prototype, "businessDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ExecuteNightAuditDto.prototype, "rollOverOverdue", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: true }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], ExecuteNightAuditDto.prototype, "postNightlyTariff", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], ExecuteNightAuditDto.prototype, "notes", void 0);
class SubmitShiftHandoverDto {
    shiftName;
    openingCash;
    cashCollected;
    upiCollected;
    cardCollected;
    pettyCashSpent;
    actualCash;
    varianceReason;
    handoverNotes;
}
exports.SubmitShiftHandoverDto = SubmitShiftHandoverDto;
__decorate([
    (0, swagger_1.ApiProperty)({ default: 'Morning' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitShiftHandoverDto.prototype, "shiftName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SubmitShiftHandoverDto.prototype, "openingCash", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SubmitShiftHandoverDto.prototype, "cashCollected", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SubmitShiftHandoverDto.prototype, "upiCollected", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SubmitShiftHandoverDto.prototype, "cardCollected", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SubmitShiftHandoverDto.prototype, "pettyCashSpent", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], SubmitShiftHandoverDto.prototype, "actualCash", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitShiftHandoverDto.prototype, "varianceReason", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], SubmitShiftHandoverDto.prototype, "handoverNotes", void 0);
class CreatePropertyExpenseDto {
    category;
    title;
    amount;
    paymentMethod;
    vendorName;
    receiptUrl;
    expenseDate;
}
exports.CreatePropertyExpenseDto = CreatePropertyExpenseDto;
__decorate([
    (0, swagger_1.ApiProperty)({ default: 'UTILITIES' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePropertyExpenseDto.prototype, "category", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePropertyExpenseDto.prototype, "title", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreatePropertyExpenseDto.prototype, "amount", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ default: 'CASH' }),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePropertyExpenseDto.prototype, "paymentMethod", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePropertyExpenseDto.prototype, "vendorName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePropertyExpenseDto.prototype, "receiptUrl", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePropertyExpenseDto.prototype, "expenseDate", void 0);
class CreateMaintenanceTicketDto {
    roomNumber;
    issueDescription;
    severity;
    isOutOfOrder;
    oooStartDate;
    oooEndDate;
}
exports.CreateMaintenanceTicketDto = CreateMaintenanceTicketDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaintenanceTicketDto.prototype, "roomNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaintenanceTicketDto.prototype, "issueDescription", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'MEDIUM' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateMaintenanceTicketDto.prototype, "severity", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: false }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], CreateMaintenanceTicketDto.prototype, "isOutOfOrder", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateMaintenanceTicketDto.prototype, "oooStartDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateMaintenanceTicketDto.prototype, "oooEndDate", void 0);
class UpdateMaintenanceTicketDto {
    status;
    isOutOfOrder;
}
exports.UpdateMaintenanceTicketDto = UpdateMaintenanceTicketDto;
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateMaintenanceTicketDto.prototype, "status", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsBoolean)(),
    __metadata("design:type", Boolean)
], UpdateMaintenanceTicketDto.prototype, "isOutOfOrder", void 0);
class CreateLostFoundItemDto {
    roomNumber;
    itemName;
    locationFound;
    foundBy;
    guestName;
    guestPhone;
}
exports.CreateLostFoundItemDto = CreateLostFoundItemDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateLostFoundItemDto.prototype, "roomNumber", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateLostFoundItemDto.prototype, "itemName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateLostFoundItemDto.prototype, "locationFound", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateLostFoundItemDto.prototype, "foundBy", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateLostFoundItemDto.prototype, "guestName", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateLostFoundItemDto.prototype, "guestPhone", void 0);
class UpdateRolePermissionsDto {
    roleName;
    permissions;
}
exports.UpdateRolePermissionsDto = UpdateRolePermissionsDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], UpdateRolePermissionsDto.prototype, "roleName", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], UpdateRolePermissionsDto.prototype, "permissions", void 0);
class CreateSeasonalPricingDto {
    name;
    description;
    roomTypeId;
    roomTypeIds;
    startDate;
    endDate;
    adjustmentType;
    adjustmentValue;
    minStayDays;
}
exports.CreateSeasonalPricingDto = CreateSeasonalPricingDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSeasonalPricingDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSeasonalPricingDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSeasonalPricingDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ type: [String] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreateSeasonalPricingDto.prototype, "roomTypeIds", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateSeasonalPricingDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateSeasonalPricingDto.prototype, "endDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'PERCENT_INCREASE' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateSeasonalPricingDto.prototype, "adjustmentType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateSeasonalPricingDto.prototype, "adjustmentValue", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 1 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreateSeasonalPricingDto.prototype, "minStayDays", void 0);
class CreateDynamicPricingRuleDto {
    name;
    roomTypeId;
    minOccupancyPct;
    maxOccupancyPct;
    adjustmentType;
    adjustmentValue;
    minAllowedPrice;
    maxAllowedPrice;
    startDate;
    endDate;
    priority;
}
exports.CreateDynamicPricingRuleDto = CreateDynamicPricingRuleDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDynamicPricingRuleDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDynamicPricingRuleDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ default: 0 }),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreateDynamicPricingRuleDto.prototype, "minOccupancyPct", void 0);
__decorate([
    (0, swagger_1.ApiProperty)({ default: 100 }),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreateDynamicPricingRuleDto.prototype, "maxOccupancyPct", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 'PERCENT_INCREASE' }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreateDynamicPricingRuleDto.prototype, "adjustmentType", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateDynamicPricingRuleDto.prototype, "adjustmentValue", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateDynamicPricingRuleDto.prototype, "minAllowedPrice", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreateDynamicPricingRuleDto.prototype, "maxAllowedPrice", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateDynamicPricingRuleDto.prototype, "startDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreateDynamicPricingRuleDto.prototype, "endDate", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 1 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreateDynamicPricingRuleDto.prototype, "priority", void 0);
class CreatePackageDto {
    name;
    description;
    roomTypeId;
    price;
    durationNights;
    includedServices;
    validFrom;
    validTo;
}
exports.CreatePackageDto = CreatePackageDto;
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePackageDto.prototype, "name", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePackageDto.prototype, "description", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    __metadata("design:type", String)
], CreatePackageDto.prototype, "roomTypeId", void 0);
__decorate([
    (0, swagger_1.ApiProperty)(),
    (0, class_validator_1.IsNumber)(),
    __metadata("design:type", Number)
], CreatePackageDto.prototype, "price", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: 1 }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsInt)(),
    __metadata("design:type", Number)
], CreatePackageDto.prototype, "durationNights", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)({ default: [] }),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsArray)(),
    __metadata("design:type", Array)
], CreatePackageDto.prototype, "includedServices", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePackageDto.prototype, "validFrom", void 0);
__decorate([
    (0, swagger_1.ApiPropertyOptional)(),
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsDateString)(),
    __metadata("design:type", String)
], CreatePackageDto.prototype, "validTo", void 0);
//# sourceMappingURL=hotel-extranet.dto.js.map