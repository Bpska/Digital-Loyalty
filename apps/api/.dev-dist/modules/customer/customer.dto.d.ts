export declare class CouponQueryDto {
    businessId?: string;
}
export declare class ValidateCouponDto {
    businessId: string;
    code: string;
    subtotal: string;
}
export declare class CustomerPageDto {
    cursor?: string;
    limit: number;
    business?: string;
}
export declare class NearbyBranchesQueryDto {
    branchId?: string;
    businessId?: string;
    latitude?: number;
    longitude?: number;
    limit: number;
    north?: number;
    south?: number;
    east?: number;
    west?: number;
}
export declare class UpdateCustomerProfileDto {
    name: string;
    email: string;
}
export declare class ChangeCustomerPasswordDto {
    currentPassword: string;
    newPassword: string;
}
export declare class SupportMessageDto {
    message: string;
    category?: string;
    preferredChannel?: string;
    attachmentUrl?: string;
    businessId?: string;
}
export declare class RegisterPushDeviceDto {
    token: string;
    platform: string;
}
export declare class GenerateReviewDto {
    businessId: string;
    rating: number;
}
export declare class TrackReviewDto {
    reviewGenerationId: string;
    selectedReview?: string;
}
export declare class SubmitCheckInDto {
    businessId: string;
    branchId: string;
    token: string;
    latitude?: number;
    longitude?: number;
    billAmount?: number;
}
export declare class SubmitVibeReviewDto {
    businessId?: string;
    branchId?: string;
    guestName?: string;
    rating: number;
    vibeTags?: string[];
    dimensionRatings?: Record<string, number>;
    comment?: string;
    stayDetails?: string;
}
export declare class VibeOverviewQueryDto {
    businessId?: string;
}
export declare class LoyaltyFrequencyQueryDto {
    businessId?: string;
    timeRange?: string;
}
