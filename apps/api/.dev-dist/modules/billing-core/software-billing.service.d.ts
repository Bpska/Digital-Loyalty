import { Prisma, type SoftwarePayment } from "@prisma/client";
import type { AuthPrincipal } from "../../common/http/request-context";
import { PrismaService } from "../../database/prisma.service";
import { SoftwareGatewayService, type GatewayPayment } from "./software-gateway.service";
import { SoftwareManualPaymentDto, SoftwareOrderDto, SoftwarePaymentQuery, SoftwareVerifyDto } from "./software-billing.dto";
export declare function nextBillingDate(start: Date, cycle: "MONTHLY" | "YEARLY"): Date;
export declare class SoftwareBillingService {
    private readonly prisma;
    private readonly gateway;
    constructor(prisma: PrismaService, gateway: SoftwareGatewayService);
    pricing(): Promise<{
        gatewayConfigured: boolean;
        currency: string;
        plans: {
            id: string;
            name: string;
            priceMonthly: number;
            priceYearly: number | null;
            features: Prisma.JsonValue;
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
    private authorize;
    private quote;
    createOrder(p: AuthPrincipal, dto: SoftwareOrderDto): Promise<{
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
    reconcile(row: SoftwarePayment, payment: GatewayPayment, actorId?: string): Promise<void>;
    private lock;
    private activate;
    private audit;
    webhook(raw: Buffer, signature?: string): Promise<{
        accepted: boolean;
        ignored: boolean;
    } | {
        accepted: boolean;
        ignored?: never;
    }>;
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
            after: Prisma.JsonValue;
        }[];
    }>;
    sync(id: string, actorId: string): Promise<{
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
            after: Prisma.JsonValue;
        }[];
    }>;
    options(search?: string): Promise<{
        gatewayConfigured: boolean;
        currency: string;
        plans: {
            id: string;
            name: string;
            priceMonthly: number;
            priceYearly: number | null;
            features: Prisma.JsonValue;
        }[];
        businesses: {
            id: string;
            name: string;
        }[];
    }>;
    manual(actorId: string, dto: SoftwareManualPaymentDto): Promise<{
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
}
