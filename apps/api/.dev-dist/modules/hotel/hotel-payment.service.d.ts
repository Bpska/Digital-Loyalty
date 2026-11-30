import { OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import type { Environment } from '../../config/environment';
import { PrismaService } from '../../database/prisma.service';
import { TenantPrismaService } from '../../database/tenant-prisma.service';
import type { CancelHotelBookingDto, VerifyHotelPaymentDto } from './dto/hotel-payment.dto';
import { RazorpayClient } from './payments/razorpay.client';
type WebhookPayload = {
    event?: string;
    payload?: {
        payment?: {
            entity?: Record<string, unknown>;
        };
        refund?: {
            entity?: Record<string, unknown>;
        };
    };
};
export declare class HotelPaymentService implements OnModuleInit, OnModuleDestroy {
    private readonly prisma;
    private readonly tenants;
    private readonly gateway;
    private readonly config;
    private timer?;
    constructor(prisma: PrismaService, tenants: TenantPrismaService, gateway: RazorpayClient, config: ConfigService<Environment, true>);
    onModuleInit(): void;
    onModuleDestroy(): void;
    createOrder(userId: string, key: string, bookingId: string): Promise<{
        paymentId: string;
        orderId: string;
        keyId: string;
        amountPaise: number;
        currency: string;
        bookingId: string;
        bookingNumber: string;
        prefill: {
            name: string;
            email: string | null;
            contact: string;
        };
    }>;
    verifyCheckout(userId: string, bookingId: string, dto: VerifyHotelPaymentDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        currency: string;
        status: import(".prisma/client").$Enums.HotelGatewayPaymentStatus;
        amount: Prisma.Decimal;
        bookingId: string;
        provider: string;
        providerOrderId: string | null;
        providerPaymentId: string | null;
        receipt: string;
        failureCode: string | null;
        failureMessage: string | null;
        providerPayload: Prisma.JsonValue | null;
        capturedAt: Date | null;
    }>;
    webhook(rawBody: Buffer, signature: string | undefined, eventId: string | undefined, body: WebhookPayload): Promise<{
        accepted: boolean;
        duplicate: boolean;
    }>;
    cancel(userId: string, key: string, bookingId: string, dto: CancelHotelBookingDto): Promise<{
        booking: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: Prisma.Decimal;
            grandTotal: Prisma.Decimal;
            taxTotal: Prisma.Decimal;
            paymentMode: import(".prisma/client").$Enums.HotelPaymentMode;
            guestName: string;
            propertyId: string;
            customerUserId: string;
            holdId: string | null;
            quoteId: string;
            bookingNumber: string;
            checkIn: Date;
            checkOut: Date;
            nightsCount: number;
            guestEmail: string | null;
            guestPhone: string;
            arrivalTime: string | null;
            specialRequests: string | null;
            policySnapshot: Prisma.JsonValue;
            priceSnapshot: Prisma.JsonValue;
            roomTotal: Prisma.Decimal;
            feeTotal: Prisma.Decimal;
            paidAmount: Prisma.Decimal;
            balanceAmount: Prisma.Decimal;
            advanceAmount: Prisma.Decimal;
            paymentExpiresAt: Date | null;
            cancelledAt: Date | null;
        };
        cancellation: {
            penaltyAmount: string;
            refundAmount: string;
        };
        refund: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelRefundStatus;
            reason: string | null;
            amount: Prisma.Decimal;
            bookingId: string;
            providerPayload: Prisma.JsonValue | null;
            providerRefundId: string | null;
            penaltyAmount: Prisma.Decimal;
            processedAt: Date | null;
            paymentId: string;
        } | null;
    }>;
    customerPayments(userId: string, bookingId: string): Prisma.PrismaPromise<({
        refunds: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelRefundStatus;
            reason: string | null;
            amount: Prisma.Decimal;
            bookingId: string;
            providerPayload: Prisma.JsonValue | null;
            providerRefundId: string | null;
            penaltyAmount: Prisma.Decimal;
            processedAt: Date | null;
            paymentId: string;
        }[];
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        currency: string;
        status: import(".prisma/client").$Enums.HotelGatewayPaymentStatus;
        amount: Prisma.Decimal;
        bookingId: string;
        provider: string;
        providerOrderId: string | null;
        providerPaymentId: string | null;
        receipt: string;
        failureCode: string | null;
        failureMessage: string | null;
        providerPayload: Prisma.JsonValue | null;
        capturedAt: Date | null;
    })[]>;
    businessPayments(businessId: string, status?: string): Promise<({
        refunds: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelRefundStatus;
            reason: string | null;
            amount: Prisma.Decimal;
            bookingId: string;
            providerPayload: Prisma.JsonValue | null;
            providerRefundId: string | null;
            penaltyAmount: Prisma.Decimal;
            processedAt: Date | null;
            paymentId: string;
        }[];
        booking: {
            guestName: string;
            bookingNumber: string;
            property: {
                name: string;
            };
        };
    } & {
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        currency: string;
        status: import(".prisma/client").$Enums.HotelGatewayPaymentStatus;
        amount: Prisma.Decimal;
        bookingId: string;
        provider: string;
        providerOrderId: string | null;
        providerPaymentId: string | null;
        receipt: string;
        failureCode: string | null;
        failureMessage: string | null;
        providerPayload: Prisma.JsonValue | null;
        capturedAt: Date | null;
    })[]>;
    private capture;
    private fail;
    private refundProcessed;
    private releaseInventory;
    private expirePendingBookings;
    private orderResponse;
    private mutate;
    private event;
    private paise;
    private requireKey;
    private notFound;
}
export {};
