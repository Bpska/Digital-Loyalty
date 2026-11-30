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
exports.SoftwareGatewayService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const node_crypto_1 = require("node:crypto");
let SoftwareGatewayService = class SoftwareGatewayService {
    config;
    constructor(config) {
        this.config = config;
    }
    configured() {
        return Boolean(this.config.get("RAZORPAY_KEY_ID") &&
            this.config.get("RAZORPAY_KEY_SECRET"));
    }
    keyId() {
        return this.required("RAZORPAY_KEY_ID");
    }
    verifyCheckout(orderId, paymentId, signature) {
        return this.verify(`${orderId}|${paymentId}`, signature, this.required("RAZORPAY_KEY_SECRET"));
    }
    verifyWebhook(raw, signature) {
        return this.verify(raw, signature, this.required("RAZORPAY_WEBHOOK_SECRET"));
    }
    verify(value, signature, secret) {
        const expected = (0, node_crypto_1.createHmac)("sha256", secret).update(value).digest("hex");
        return (/^[a-f0-9]{64}$/i.test(signature) &&
            (0, node_crypto_1.timingSafeEqual)(Buffer.from(expected, "hex"), Buffer.from(signature, "hex")));
    }
    async createOrder(id, amount, businessId) {
        return this.request("/orders", {
            amount,
            currency: "INR",
            receipt: id,
            notes: { businessId, purpose: "heylane_software" },
        });
    }
    fetchPayment(id) {
        return this.request(`/payments/${encodeURIComponent(id)}`);
    }
    async fetchOrderPayments(id) {
        return this.request(`/orders/${encodeURIComponent(id)}/payments`);
    }
    required(key) {
        const value = this.config.get(key);
        if (!value)
            throw new common_1.ServiceUnavailableException("Software payment gateway is not configured. Contact HeyLane support.");
        return value;
    }
    async request(path, body) {
        const auth = Buffer.from(`${this.keyId()}:${this.required("RAZORPAY_KEY_SECRET")}`).toString("base64");
        try {
            const response = await fetch(`https://api.razorpay.com/v1${path}`, {
                method: body ? "POST" : "GET",
                headers: {
                    Authorization: `Basic ${auth}`,
                    "Content-Type": "application/json",
                },
                ...(body ? { body: JSON.stringify(body) } : {}),
                signal: AbortSignal.timeout(15000),
            });
            if (!response.ok)
                throw new Error("Gateway request failed");
            return await response.json();
        }
        catch {
            throw new common_1.BadGatewayException("Unable to contact Razorpay. Please retry.");
        }
    }
};
exports.SoftwareGatewayService = SoftwareGatewayService;
exports.SoftwareGatewayService = SoftwareGatewayService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService])
], SoftwareGatewayService);
//# sourceMappingURL=software-gateway.service.js.map