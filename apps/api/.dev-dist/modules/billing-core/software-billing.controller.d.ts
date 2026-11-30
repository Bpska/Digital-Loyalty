import type { FastifyRequest } from "fastify";
import type { AuthPrincipal } from "../../common/http/request-context";
import { SoftwareBillingService } from "./software-billing.service";
import { SoftwareManualPaymentDto, SoftwareOrderDto, SoftwarePaymentQuery, SoftwareVerifyDto } from "./software-billing.dto";
export declare class SoftwareCheckoutController {
    private readonly billing;
    constructor(billing: SoftwareBillingService);
    pricing(): Promise<{
        gatewayConfigured: boolean;
        currency: string;
        plans: {
            id: string;
            name: string;
            priceMonthly: number;
            priceYearly: number | null;
            features: import("@prisma/client/runtime/library").JsonValue;
        }[];
    }>;
    current(p: AuthPrincipal, businessId: string): Promise<{
        subscription: ({
            plan: {
                name: string;
            };
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            deletedAt: Date | null;
            businessId: string;
            status: import(".prisma/client").$Enums.SubscriptionStatus;
            planId: string;
            currentPeriodStart: Date;
            currentPeriodEnd: Date;
            cancelAtPeriodEnd: boolean;
            trialEndsAt: Date | null;
        }) | null;
    }>;
    order(p: AuthPrincipal, dto: SoftwareOrderDto): Promise<{
        paymentId: `${string}-${string}-${string}-${string}-${string}`;
        orderId: string;
        keyId: string;
        amount: number;
        currency: string;
        planName: string;
        billingCycle: "MONTHLY" | "YEARLY";
    }>;
    verify(p: AuthPrincipal, dto: SoftwareVerifyDto): Promise<{
        message: string;
        payment: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            createdBy: string | null;
            method: string | null;
            reference: string | null;
            note: string | null;
            paidAt: Date | null;
            planId: string;
            subscriptionId: string | null;
            billingCycle: import(".prisma/client").$Enums.SoftwareBillingCycle;
            planName: string;
            amountPaise: number;
            refundedPaise: number;
            gateway: string;
            gatewayOrderId: string | null;
            gatewayPaymentId: string | null;
            failureReason: string | null;
            periodStart: Date | null;
            periodEnd: Date | null;
        };
    }>;
    webhook(req: FastifyRequest & {
        rawBody?: Buffer;
    }, signature?: string): Promise<{
        accepted: boolean;
        ignored: boolean;
    } | {
        accepted: boolean;
        ignored?: never;
    }>;
}
export declare class AdminSoftwarePaymentsController {
    private readonly billing;
    constructor(billing: SoftwareBillingService);
    list(query: SoftwarePaymentQuery): Promise<{
        items: ({
            business: {
                id: string;
                name: string;
                status: import(".prisma/client").$Enums.BusinessStatus;
            };
            subscription: {
                status: import(".prisma/client").$Enums.SubscriptionStatus;
                currentPeriodEnd: Date;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            createdBy: string | null;
            method: string | null;
            reference: string | null;
            note: string | null;
            paidAt: Date | null;
            planId: string;
            subscriptionId: string | null;
            billingCycle: import(".prisma/client").$Enums.SoftwareBillingCycle;
            planName: string;
            amountPaise: number;
            refundedPaise: number;
            gateway: string;
            gatewayOrderId: string | null;
            gatewayPaymentId: string | null;
            failureReason: string | null;
            periodStart: Date | null;
            periodEnd: Date | null;
        })[];
        total: number;
        page: number;
        limit: number;
        summary: {
            netPaise: number;
            capturedPaise: number;
            refundedPaise: number;
            pending: number;
            failed: number;
        };
        gatewayConfigured: boolean;
    }>;
    options(search?: string): Promise<{
        gatewayConfigured: boolean;
        currency: string;
        plans: {
            id: string;
            name: string;
            priceMonthly: number;
            priceYearly: number | null;
            features: import("@prisma/client/runtime/library").JsonValue;
        }[];
        businesses: {
            id: string;
            name: string;
        }[];
    }>;
    manual(p: AuthPrincipal, dto: SoftwareManualPaymentDto): Promise<{
        payment: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            createdBy: string | null;
            method: string | null;
            reference: string | null;
            note: string | null;
            paidAt: Date | null;
            planId: string;
            subscriptionId: string | null;
            billingCycle: import(".prisma/client").$Enums.SoftwareBillingCycle;
            planName: string;
            amountPaise: number;
            refundedPaise: number;
            gateway: string;
            gatewayOrderId: string | null;
            gatewayPaymentId: string | null;
            failureReason: string | null;
            periodStart: Date | null;
            periodEnd: Date | null;
        };
        duplicate: boolean;
    }>;
    detail(id: string): Promise<{
        payment: {
            business: {
                id: string;
                name: string;
                status: import(".prisma/client").$Enums.BusinessStatus;
            };
            subscription: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                deletedAt: Date | null;
                businessId: string;
                status: import(".prisma/client").$Enums.SubscriptionStatus;
                planId: string;
                currentPeriodStart: Date;
                currentPeriodEnd: Date;
                cancelAtPeriodEnd: boolean;
                trialEndsAt: Date | null;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            createdBy: string | null;
            method: string | null;
            reference: string | null;
            note: string | null;
            paidAt: Date | null;
            planId: string;
            subscriptionId: string | null;
            billingCycle: import(".prisma/client").$Enums.SoftwareBillingCycle;
            planName: string;
            amountPaise: number;
            refundedPaise: number;
            gateway: string;
            gatewayOrderId: string | null;
            gatewayPaymentId: string | null;
            failureReason: string | null;
            periodStart: Date | null;
            periodEnd: Date | null;
        };
        history: {
            id: string;
            createdAt: Date;
            actorId: string | null;
            action: string;
            after: import("@prisma/client/runtime/library").JsonValue;
        }[];
    }>;
    sync(p: AuthPrincipal, id: string): Promise<{
        payment: {
            business: {
                id: string;
                name: string;
                status: import(".prisma/client").$Enums.BusinessStatus;
            };
            subscription: {
                id: string;
                createdAt: Date;
                updatedAt: Date;
                deletedAt: Date | null;
                businessId: string;
                status: import(".prisma/client").$Enums.SubscriptionStatus;
                planId: string;
                currentPeriodStart: Date;
                currentPeriodEnd: Date;
                cancelAtPeriodEnd: boolean;
                trialEndsAt: Date | null;
            } | null;
        } & {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            currency: string;
            status: import(".prisma/client").$Enums.PaymentStatus;
            createdBy: string | null;
            method: string | null;
            reference: string | null;
            note: string | null;
            paidAt: Date | null;
            planId: string;
            subscriptionId: string | null;
            billingCycle: import(".prisma/client").$Enums.SoftwareBillingCycle;
            planName: string;
            amountPaise: number;
            refundedPaise: number;
            gateway: string;
            gatewayOrderId: string | null;
            gatewayPaymentId: string | null;
            failureReason: string | null;
            periodStart: Date | null;
            periodEnd: Date | null;
        };
        history: {
            id: string;
            createdAt: Date;
            actorId: string | null;
            action: string;
            after: import("@prisma/client/runtime/library").JsonValue;
        }[];
    }>;
}
