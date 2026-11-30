export declare class UpdateStorefrontProfileDto {
    coverImage?: string;
    tagline?: string;
    description?: string;
    railwayDistanceKm?: number;
    busStandDistanceKm?: number;
    airportDistanceKm?: number;
    arrivalInstructions?: string;
    completenessScore?: number;
}
export declare class CreateMediaAssetDto {
    url: string;
    roomTypeId?: string;
    caption?: string;
    tag?: string;
    sortOrder?: number;
    isCover?: boolean;
}
export declare class UploadMediaDto {
    dataUrl: string;
    filename?: string;
}
export declare class CreatePromotionOfferDto {
    code?: string;
    name: string;
    discountType: string;
    discountValue: number;
    minBookingValue?: number;
    minNights?: number;
    advanceDays?: number;
    validFrom?: string;
    validTo?: string;
    isStackable?: boolean;
    offerType?: string;
    roomTypeIds?: string[];
    usageLimit?: number;
    isActive?: boolean;
}
export declare class EffectiveRatePreviewDto {
    roomTypeId: string;
    baseTariff: number;
    discountValue: number;
    discountType: 'PERCENTAGE' | 'FLAT';
    floorRate: number;
}
export declare class UpdateExtraPaxConfigDto {
    roomTypeId: string;
    baseOccupancy?: number;
    maxOccupancy?: number;
    freeChildAgeCutoff?: number;
    extraAdultCharge?: number;
    extraMattressCharge?: number;
    earlyCheckInFee?: number;
    lateCheckOutFee?: number;
    feeType?: string;
}
export declare class UpdateHourlyStayConfigDto {
    enabled: boolean;
    packHours?: number;
    checkInWindowStart?: string;
    checkInWindowEnd?: string;
    turnaroundBufferMin?: number;
    tariffRate?: number;
}
export declare class UpdateStopSellDto {
    roomTypeId?: string;
    stopSell: boolean;
    startDate: string;
    endDate: string;
}
export declare class UpdateRestrictionsMatrixDto {
    roomTypeId?: string;
    startDate: string;
    endDate: string;
    minLos?: number;
    maxLos?: number;
    closedToArrival?: boolean;
    closedToDeparture?: boolean;
}
export declare class UpdateKycStatusDto {
    status: 'APPROVED' | 'REUPLOAD_REQUESTED' | 'PENDING';
    rejectionReason?: string;
}
export declare class SaveDigitalGrcDto {
    bookingId?: string;
    bookingNumber?: string;
    guestName: string;
    guestPhone?: string;
    guestEmail?: string;
    arrivedFrom?: string;
    goingTo?: string;
    vehicleNumber?: string;
    emergencyContact?: string;
    emergencyPhone?: string;
    signatureData?: string;
}
export declare class SendInboxMessageDto {
    threadId: string;
    message: string;
    isAutoReply?: boolean;
}
export declare class ReplyReviewDto {
    reply: string;
}
export declare class ReportReviewDto {
    reason: string;
}
export declare class MarkNoShowDto {
    bookingId: string;
    notes?: string;
}
export declare class CreateDamageClaimDto {
    bookingId: string;
    amount: number;
    description: string;
    photoUrls?: string;
    postToFolio?: boolean;
}
export declare class ExecuteNightAuditDto {
    businessDate: string;
    rollOverOverdue?: boolean;
    postNightlyTariff?: boolean;
    notes?: string;
}
export declare class SubmitShiftHandoverDto {
    shiftName: string;
    openingCash: number;
    cashCollected: number;
    upiCollected: number;
    cardCollected: number;
    pettyCashSpent: number;
    actualCash: number;
    varianceReason?: string;
    handoverNotes?: string;
}
export declare class CreatePropertyExpenseDto {
    category: string;
    title: string;
    amount: number;
    paymentMethod: string;
    vendorName?: string;
    receiptUrl?: string;
    expenseDate: string;
}
export declare class CreateMaintenanceTicketDto {
    roomNumber: string;
    issueDescription: string;
    severity?: string;
    isOutOfOrder?: boolean;
    oooStartDate?: string;
    oooEndDate?: string;
}
export declare class UpdateMaintenanceTicketDto {
    status?: string;
    isOutOfOrder?: boolean;
}
export declare class CreateLostFoundItemDto {
    roomNumber: string;
    itemName: string;
    locationFound?: string;
    foundBy?: string;
    guestName?: string;
    guestPhone?: string;
}
export declare class UpdateRolePermissionsDto {
    roleName: string;
    permissions: string[];
}
export declare class CreateSeasonalPricingDto {
    name: string;
    description?: string;
    roomTypeId?: string;
    roomTypeIds?: string[];
    startDate: string;
    endDate: string;
    adjustmentType?: string;
    adjustmentValue: number;
    minStayDays?: number;
}
export declare class CreateDynamicPricingRuleDto {
    name: string;
    roomTypeId?: string;
    minOccupancyPct: number;
    maxOccupancyPct: number;
    adjustmentType?: string;
    adjustmentValue: number;
    minAllowedPrice?: number;
    maxAllowedPrice?: number;
    startDate?: string;
    endDate?: string;
    priority?: number;
}
export declare class CreatePackageDto {
    name: string;
    description?: string;
    roomTypeId?: string;
    price: number;
    durationNights?: number;
    includedServices?: string[];
    validFrom?: string;
    validTo?: string;
}
