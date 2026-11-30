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
exports.RazorpayClient = void 0;
const node_crypto_1 = require("node:crypto");
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const domain_exception_1 = require("../../../common/errors/domain.exception");
const error_codes_1 = require("../../../common/errors/error-codes");
let RazorpayClient = class RazorpayClient {
    config;
    constructor(config) {
        this.config = config;
    }
    keyId() { return this.required('RAZORPAY_KEY_ID'); }
    async createOrder(input) { return this.post('/orders', { amount: input.amountPaise, currency: 'INR', receipt: input.receipt, notes: input.notes }); }
    async refund(paymentId, amountPaise, notes) { return this.post(`/payments/${encodeURIComponent(paymentId)}/refund`, { amount: amountPaise, notes }); }
    verifyCheckout(orderId, paymentId, signature) { return this.verify(`${orderId}|${paymentId}`, signature, this.required('RAZORPAY_KEY_SECRET')); }
    verifyWebhook(raw, signature) { return this.verify(raw, signature, this.required('RAZORPAY_WEBHOOK_SECRET')); }
    verify(value, signature, secret) { const expected = (0, node_crypto_1.createHmac)('sha256', secret).update(value).digest('hex'); return signature.length === expected.length && (0, node_crypto_1.timingSafeEqual)(Buffer.from(signature), Buffer.from(expected)); }
    required(key) { const value = this.config.get(key, { infer: true }); if (!value)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_FAILED, `${key} is not configured`, common_1.HttpStatus.SERVICE_UNAVAILABLE); return value; }
    async post(path, body) { const auth = Buffer.from(`${this.required('RAZORPAY_KEY_ID')}:${this.required('RAZORPAY_KEY_SECRET')}`).toString('base64'); let response; try {
        response = await fetch(`https://api.razorpay.com/v1${path}`, { method: 'POST', headers: { Authorization: `Basic ${auth}`, 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    }
    catch {
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_FAILED, 'Payment gateway is unavailable', common_1.HttpStatus.BAD_GATEWAY);
    } const payload = await response.json(); if (!response.ok)
        throw new domain_exception_1.DomainException(error_codes_1.ErrorCode.PAYMENT_FAILED, 'Payment gateway rejected the request', common_1.HttpStatus.BAD_GATEWAY, { provider: payload }); return payload; }
};
exports.RazorpayClient = RazorpayClient;
exports.RazorpayClient = RazorpayClient = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], RazorpayClient);
//# sourceMappingURL=razorpay.client.js.map