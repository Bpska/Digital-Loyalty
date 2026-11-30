import type { FastifyRequest } from 'fastify';
import type { AuthPrincipal } from '../../common/http/request-context';
import { CancelHotelBookingDto, VerifyHotelPaymentDto } from './dto/hotel-payment.dto';
import { HotelPaymentService } from './hotel-payment.service';
export declare class CustomerHotelPaymentController {
    private readonly payments;
    constructor(payments: HotelPaymentService);
    order(p: AuthPrincipal, key: string, bookingId: string): Promise<{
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
    verify(p: AuthPrincipal, bookingId: string, dto: VerifyHotelPaymentDto): Promise<{
        id: string;
        createdAt: Date;
        updatedAt: Date;
        businessId: string;
        currency: string;
        status: import(".prisma/client").$Enums.HotelGatewayPaymentStatus;
        amount: import("@prisma/client/runtime/library").Decimal;
        bookingId: string;
        provider: string;
        providerOrderId: string | null;
        providerPaymentId: string | null;
        receipt: string;
        failureCode: string | null;
        failureMessage: string | null;
        providerPayload: import("@prisma/client/runtime/library").JsonValue | null;
        capturedAt: Date | null;
    }>;
    list(p: AuthPrincipal, bookingId: string): import(".prisma/client").Prisma.PrismaPromise<({
        refunds: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelRefundStatus;
            reason: string | null;
            amount: import("@prisma/client/runtime/library").Decimal;
            bookingId: string;
            providerPayload: import("@prisma/client/runtime/library").JsonValue | null;
            providerRefundId: string | null;
            penaltyAmount: import("@prisma/client/runtime/library").Decimal;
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
        amount: import("@prisma/client/runtime/library").Decimal;
        bookingId: string;
        provider: string;
        providerOrderId: string | null;
        providerPaymentId: string | null;
        receipt: string;
        failureCode: string | null;
        failureMessage: string | null;
        providerPayload: import("@prisma/client/runtime/library").JsonValue | null;
        capturedAt: Date | null;
    })[]>;
    cancel(p: AuthPrincipal, key: string, bookingId: string, dto: CancelHotelBookingDto): Promise<{
        booking: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelBookingStatus;
            version: number;
            channel: import(".prisma/client").$Enums.HotelBookingChannel;
            discountTotal: import("@prisma/client/runtime/library").Decimal;
            grandTotal: import("@prisma/client/runtime/library").Decimal;
            taxTotal: import("@prisma/client/runtime/library").Decimal;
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
            policySnapshot: import("@prisma/client/runtime/library").JsonValue;
            priceSnapshot: import("@prisma/client/runtime/library").JsonValue;
            roomTotal: import("@prisma/client/runtime/library").Decimal;
            feeTotal: import("@prisma/client/runtime/library").Decimal;
            paidAmount: import("@prisma/client/runtime/library").Decimal;
            balanceAmount: import("@prisma/client/runtime/library").Decimal;
            advanceAmount: import("@prisma/client/runtime/library").Decimal;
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
            amount: import("@prisma/client/runtime/library").Decimal;
            bookingId: string;
            providerPayload: import("@prisma/client/runtime/library").JsonValue | null;
            providerRefundId: string | null;
            penaltyAmount: import("@prisma/client/runtime/library").Decimal;
            processedAt: Date | null;
            paymentId: string;
        } | null;
    }>;
}
export declare class HotelPaymentWebhookController {
    private readonly payments;
    constructor(payments: HotelPaymentService);
    webhook(request: FastifyRequest & {
        rawBody?: Buffer | string;
    }, signature?: string, eventId?: string): Promise<{
        accepted: boolean;
        duplicate: boolean;
    }>;
}
export declare class BusinessHotelPaymentController {
    private readonly payments;
    constructor(payments: HotelPaymentService);
    list(p: AuthPrincipal, status?: string): Promise<({
        refunds: {
            id: string;
            createdAt: Date;
            updatedAt: Date;
            businessId: string;
            status: import(".prisma/client").$Enums.HotelRefundStatus;
            reason: string | null;
            amount: import("@prisma/client/runtime/library").Decimal;
            bookingId: string;
            providerPayload: import("@prisma/client/runtime/library").JsonValue | null;
            providerRefundId: string | null;
            penaltyAmount: import("@prisma/client/runtime/library").Decimal;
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
        amount: import("@prisma/client/runtime/library").Decimal;
        bookingId: string;
        provider: string;
        providerOrderId: string | null;
        providerPaymentId: string | null;
        receipt: string;
        failureCode: string | null;
        failureMessage: string | null;
        providerPayload: import("@prisma/client/runtime/library").JsonValue | null;
        capturedAt: Date | null;
    })[]>;
}
