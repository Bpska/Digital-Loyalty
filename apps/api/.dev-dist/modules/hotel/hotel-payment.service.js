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
exports.HotelPaymentService = void 0;
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
const domain_exception_1 = require("../../common/errors/domain.exception");
const error_codes_1 = require("../../common/errors/error-codes");
const prisma_service_1 = require("../../database/prisma.service");
const tenant_prisma_service_1 = require("../../database/tenant-prisma.service");
const hotel_cancellation_rules_1 = require("./payments/hotel-cancellation.rules");
const razorpay_client_1 = require("./payments/razorpay.client");
let HotelPaymentService = class HotelPaymentService {
    prisma;
    tenants;
    gateway;
    config;
    timer;
    constructor(prisma, tenants, gateway, config) {
        this.prisma = prisma;
        this.tenants = tenants;
        this.gateway = gateway;
        this.config = config;
    }
    onModuleInit() { if (!this.prisma?.hotelBooking)
        return; this.timer = setInterval(() => void this.expirePendingBookings(), 60_000); this.timer.unref(); }
    onModuleDestroy() { if (this.timer)
        clearInterval(this.timer); }
    async createOrder(userId, key, bookingId) {
        this.requireKey(key);
        const booking = await this.prisma.hotelBooking.findFirst({ where: { id: bookingId, customerUserId: userId } });
        if (!booking)
            this.notFound('Booking');
        if (booking.status !== 'PENDING_PAYMENT' || booking.advanceAmount.lte(0))
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'This booking does not require an advance payment', common_1.HttpStatus.CONFLICT);
        if (booking.paymentExpiresAt && booking.paymentExpiresAt <= new Date())
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_FAILED, 'Payment window expired', common_1.HttpStatus.CONFLICT);
        return this.mutate(booking.businessId, userId, key, 'hotel.payment.order_created', { bookingId }, async (tx) => {
            const existing = await tx.hotelGatewayPayment.findFirst({ where: { bookingId, status: { in: ['CREATED', 'AUTHORIZED'] } }, orderBy: { createdAt: 'desc' } });
            if (existing?.providerOrderId)
                return this.orderResponse(existing.id, existing.providerOrderId, existing.amount, booking);
            const id = (0, uuid_1.v7)(), receipt = `hotel_${id.replaceAll('-', '').slice(0, 24)}`;
            await tx.hotelGatewayPayment.create({ data: { id, businessId: booking.businessId, bookingId, receipt, amount: booking.advanceAmount } });
            const order = await this.gateway.createOrder({ amountPaise: this.paise(booking.advanceAmount), receipt, notes: { bookingId, bookingNumber: booking.bookingNumber } });
            const updated = await tx.hotelGatewayPayment.update({ where: { id }, data: { providerOrderId: order.id, providerPayload: order } });
            return this.orderResponse(updated.id, order.id, updated.amount, booking);
        });
    }
    async verifyCheckout(userId, bookingId, dto) { const booking = await this.prisma.hotelBooking.findFirst({ where: { id: bookingId, customerUserId: userId } }); if (!booking)
        this.notFound('Booking'); if (!this.gateway.verifyCheckout(dto.razorpayOrderId, dto.razorpayPaymentId, dto.razorpaySignature))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_SIGNATURE_INVALID, 'Payment signature is invalid', common_1.HttpStatus.BAD_REQUEST); return this.tenants.forTenant(booking.businessId, async (tx) => { const payment = await tx.hotelGatewayPayment.findFirst({ where: { bookingId, providerOrderId: dto.razorpayOrderId } }); if (!payment)
        this.notFound('Payment order'); if (payment.status === 'CAPTURED')
        return payment; return tx.hotelGatewayPayment.update({ where: { id: payment.id }, data: { providerPaymentId: dto.razorpayPaymentId, status: 'AUTHORIZED' } }); }); }
    async webhook(rawBody, signature, eventId, body) { if (!signature || !this.gateway.verifyWebhook(rawBody, signature))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_SIGNATURE_INVALID, 'Webhook signature is invalid', common_1.HttpStatus.UNAUTHORIZED); const providerEventId = eventId ?? (0, node_crypto_1.createHash)('sha256').update(rawBody).digest('hex'); return this.prisma.$transaction(async (tx) => { if (await tx.hotelPaymentWebhook.findUnique({ where: { providerEventId } }))
        return { accepted: true, duplicate: true }; const event = body.event ?? 'unknown'; const paymentEntity = body.payload?.payment?.entity; const refundEntity = body.payload?.refund?.entity; if (event === 'payment.captured' && paymentEntity)
        await this.capture(tx, paymentEntity);
    else if (event === 'payment.failed' && paymentEntity)
        await this.fail(tx, paymentEntity);
    else if (event === 'refund.processed' && refundEntity)
        await this.refundProcessed(tx, refundEntity); await tx.hotelPaymentWebhook.create({ data: { id: (0, uuid_1.v7)(), providerEventId, eventType: event, payload: body } }); return { accepted: true, duplicate: false }; }); }
    async cancel(userId, key, bookingId, dto) {
        this.requireKey(key);
        const booking = await this.prisma.hotelBooking.findFirst({ where: { id: bookingId, customerUserId: userId } });
        if (!booking)
            this.notFound('Booking');
        return this.mutate(booking.businessId, userId, key, 'hotel.booking.customer_cancelled', { bookingId, dto }, async (tx) => {
            const rows = await tx.$queryRaw(client_1.Prisma.sql `SELECT id,status FROM hotel_bookings WHERE id=${bookingId}::uuid FOR UPDATE`);
            if (!rows[0] || !['PENDING_PAYMENT', 'CONFIRMED'].includes(rows[0].status))
                throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.VALIDATION_FAILED, 'Booking cannot be cancelled in its current state', common_1.HttpStatus.CONFLICT);
            const current = await tx.hotelBooking.findUniqueOrThrow({ where: { id: bookingId }, include: { payments: { where: { status: { in: ['CAPTURED', 'PARTIALLY_REFUNDED'] } }, orderBy: { capturedAt: 'desc' } } } });
            const policy = current.policySnapshot.cancellation ?? {};
            const price = current.priceSnapshot;
            const amounts = (0, hotel_cancellation_rules_1.cancellationAmounts)({ now: new Date(), checkIn: current.checkIn, paid: current.paidAmount, grandTotal: current.grandTotal, policy, nightly: price.nightly ?? [] });
            let refund = null;
            const payment = current.payments[0];
            if (amounts.refund.gt(0) && payment?.providerPaymentId) {
                const response = await this.gateway.refund(payment.providerPaymentId, this.paise(amounts.refund), { bookingId, bookingNumber: current.bookingNumber });
                refund = await tx.hotelRefund.create({ data: { id: (0, uuid_1.v7)(), businessId: current.businessId, bookingId, paymentId: payment.id, providerRefundId: response.id, amount: amounts.refund, penaltyAmount: amounts.penalty, status: response.status === 'processed' ? 'PROCESSED' : 'PENDING', ...(dto.reason ? { reason: dto.reason } : {}), providerPayload: response, ...(response.status === 'processed' ? { processedAt: new Date() } : {}) } });
                await tx.hotelGatewayPayment.update({ where: { id: payment.id }, data: { status: amounts.refund.equals(current.paidAmount) ? 'REFUNDED' : 'PARTIALLY_REFUNDED' } });
            }
            await this.releaseInventory(tx, bookingId);
            const updated = await tx.hotelBooking.update({ where: { id: bookingId }, data: { status: 'CANCELLED', cancelledAt: new Date(), version: { increment: 1 }, ...(refund?.status === 'PROCESSED' ? { paidAmount: { decrement: amounts.refund }, balanceAmount: current.grandTotal.minus(current.paidAmount).add(amounts.refund) } : {}) } });
            await tx.hotelBookingHistory.create({ data: { id: (0, uuid_1.v7)(), businessId: current.businessId, bookingId, actorId: userId, fromStatus: current.status, toStatus: 'CANCELLED', reason: dto.reason ?? 'Cancelled by customer' } });
            return { booking: updated, cancellation: { penaltyAmount: amounts.penalty.toFixed(2), refundAmount: amounts.refund.toFixed(2) }, refund };
        });
    }
    customerPayments(userId, bookingId) { return this.prisma.hotelGatewayPayment.findMany({ where: { bookingId, booking: { customerUserId: userId } }, include: { refunds: true }, orderBy: { createdAt: 'desc' } }); }
    businessPayments(businessId, status) { return this.tenants.forTenant(businessId, (tx) => tx.hotelGatewayPayment.findMany({ where: { businessId, ...(status ? { status: status } : {}) }, include: { booking: { select: { bookingNumber: true, guestName: true, property: { select: { name: true } } } }, refunds: true }, orderBy: { createdAt: 'desc' } })); }
    async capture(tx, entity) { const orderId = String(entity.order_id ?? ''), providerPaymentId = String(entity.id ?? ''); const payment = await tx.hotelGatewayPayment.findFirst({ where: { providerOrderId: orderId }, include: { booking: true } }); if (!payment || payment.status === 'CAPTURED')
        return; if (Number(entity.amount) !== this.paise(payment.amount))
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_FAILED, 'Captured amount does not match the payment order', common_1.HttpStatus.CONFLICT); await tx.hotelGatewayPayment.update({ where: { id: payment.id }, data: { providerPaymentId, status: 'CAPTURED', capturedAt: new Date(), providerPayload: entity } }); const paid = payment.booking.paidAmount.add(payment.amount); await tx.hotelBooking.update({ where: { id: payment.bookingId }, data: { paidAmount: paid, balanceAmount: client_1.Prisma.Decimal.max(0, payment.booking.grandTotal.minus(paid)), ...(payment.booking.status === 'PENDING_PAYMENT' ? { status: 'CONFIRMED', paymentExpiresAt: null, version: { increment: 1 } } : {}) } }); if (payment.booking.status !== 'PENDING_PAYMENT') {
        await this.event(tx, payment.businessId, 'hotel.payment.late_capture_refund_required', payment.bookingId, { paymentId: payment.id, providerPaymentId });
        return;
    } await tx.hotelBookingHistory.create({ data: { id: (0, uuid_1.v7)(), businessId: payment.businessId, bookingId: payment.bookingId, fromStatus: 'PENDING_PAYMENT', toStatus: 'CONFIRMED', reason: 'Advance payment captured' } }); await this.event(tx, payment.businessId, 'hotel.payment.captured', payment.bookingId, { paymentId: payment.id, providerPaymentId }); }
    async fail(tx, entity) { const payment = await tx.hotelGatewayPayment.findFirst({ where: { providerOrderId: String(entity.order_id ?? '') } }); if (!payment)
        return; const error = entity.error_description ?? entity.error_reason; await tx.hotelGatewayPayment.update({ where: { id: payment.id }, data: { status: 'FAILED', providerPaymentId: String(entity.id ?? ''), failureCode: String(entity.error_code ?? 'FAILED'), failureMessage: String(error ?? 'Payment failed'), providerPayload: entity } }); await this.event(tx, payment.businessId, 'hotel.payment.failed', payment.bookingId, { paymentId: payment.id }); }
    async refundProcessed(tx, entity) { const refund = await tx.hotelRefund.findFirst({ where: { providerRefundId: String(entity.id ?? '') }, include: { booking: true } }); if (!refund || refund.status === 'PROCESSED')
        return; await tx.hotelRefund.update({ where: { id: refund.id }, data: { status: 'PROCESSED', processedAt: new Date(), providerPayload: entity } }); await tx.hotelBooking.update({ where: { id: refund.bookingId }, data: { paidAmount: { decrement: refund.amount }, balanceAmount: refund.booking.balanceAmount.add(refund.amount) } }); }
    async releaseInventory(tx, bookingId) { const nights = await tx.hotelBookingNight.findMany({ where: { bookingId } }); for (const night of nights) {
        await tx.$queryRaw(client_1.Prisma.sql `SELECT id FROM hotel_inventory_days WHERE id=${night.inventoryDayId}::uuid FOR UPDATE`);
        await tx.hotelInventoryDay.update({ where: { id: night.inventoryDayId }, data: { sold: { decrement: night.quantity }, version: { increment: 1 } } });
    } }
    async expirePendingBookings() { const due = await this.prisma.hotelBooking.findMany({ where: { status: 'PENDING_PAYMENT', paymentExpiresAt: { lte: new Date() } }, select: { id: true, businessId: true }, take: 100 }); for (const item of due)
        try {
            await this.tenants.forTenant(item.businessId, async (tx) => { const rows = await tx.$queryRaw(client_1.Prisma.sql `SELECT id FROM hotel_bookings WHERE id=${item.id}::uuid AND status='PENDING_PAYMENT' FOR UPDATE SKIP LOCKED`); if (!rows.length)
                return; await this.releaseInventory(tx, item.id); await tx.hotelBooking.update({ where: { id: item.id }, data: { status: 'EXPIRED', version: { increment: 1 } } }); await tx.hotelBookingHistory.create({ data: { id: (0, uuid_1.v7)(), businessId: item.businessId, bookingId: item.id, fromStatus: 'PENDING_PAYMENT', toStatus: 'EXPIRED', reason: 'Advance payment window expired' } }); });
        }
        catch { /* retry */ } }
    orderResponse(paymentId, orderId, amount, booking) { return { paymentId, orderId, keyId: this.gateway.keyId(), amountPaise: this.paise(amount), currency: 'INR', bookingId: booking.id, bookingNumber: booking.bookingNumber, prefill: { name: booking.guestName, email: booking.guestEmail, contact: booking.guestPhone } }; }
    mutate(businessId, actorId, key, eventType, payload, work) { const hash = (0, node_crypto_1.createHash)('sha256').update(JSON.stringify({ eventType, payload })).digest('hex'); return this.tenants.forTenant(businessId, async (tx) => { const replay = await tx.idempotencyKey.findUnique({ where: { businessId_key: { businessId, key } } }); if (replay) {
        if (replay.requestHash !== hash)
            throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_CONFLICT, 'Idempotency-Key conflict', common_1.HttpStatus.CONFLICT);
        return replay.responseBody;
    } const result = await work(tx); const json = JSON.parse(JSON.stringify(result)); await this.event(tx, businessId, eventType, businessId, { actorId }); await tx.idempotencyKey.create({ data: { id: (0, uuid_1.v7)(), businessId, key, requestHash: hash, statusCode: 200, responseBody: json, expiresAt: new Date(Date.now() + 86_400_000) } }); return result; }); }
    event(tx, businessId, eventType, aggregateId, payload) { return tx.outboxEvent.create({ data: { id: (0, uuid_1.v7)(), businessId, eventType, aggregateId, payload } }); }
    paise(value) { return new client_1.Prisma.Decimal(value).mul(100).round().toNumber(); }
    requireKey(key) { if (!key || key.length > 128)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.IDEMPOTENCY_KEY_REQUIRED, 'A valid Idempotency-Key header is required', common_1.HttpStatus.BAD_REQUEST); }
    notFound(name) { throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.RESOURCE_NOT_FOUND, `${name} not found`, common_1.HttpStatus.NOT_FOUND); }
};
exports.HotelPaymentService = HotelPaymentService;
exports.HotelPaymentService = HotelPaymentService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService, tenant_prisma_service_1.TenantPrismaService, razorpay_client_1.RazorpayClient, config_1.ConfigService])
], HotelPaymentService);
//# sourceMappingURL=hotel-payment.service.js.map