export declare class SoftwareOrderDto {
    businessId: string;
    planId: string;
    billingCycle: "MONTHLY" | "YEARLY";
}
export declare class SoftwareVerifyDto {
    businessId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
}
export declare class SoftwarePaymentQuery {
    page: number;
    limit: number;
    search?: string;
    status?: "PENDING" | "CAPTURED" | "FAILED" | "REFUNDED";
    businessId?: string;
}
export declare class SoftwareManualPaymentDto extends SoftwareOrderDto {
    reference: string;
    method: string;
    note: string;
}
export declare class CreateSoftwarePlanDto {
    name: string;
    priceMonthly: number;
    priceYearly?: number;
    features?: string[];
}
