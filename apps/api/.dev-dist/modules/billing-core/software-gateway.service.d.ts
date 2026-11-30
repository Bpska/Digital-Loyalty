import { ConfigService } from "@nestjs/config";
export interface GatewayPayment {
    id: string;
    order_id: string;
    amount: number;
    currency: string;
    status: string;
    method?: string;
    amount_refunded?: number;
    error_description?: string;
}
export declare class SoftwareGatewayService {
    private readonly config;
    constructor(config: ConfigService);
    configured(): boolean;
    keyId(): string;
    verifyCheckout(orderId: string, paymentId: string, signature: string): boolean;
    verifyWebhook(raw: Buffer, signature: string): boolean;
    private verify;
    createOrder(id: string, amount: number, businessId: string): Promise<{
        id: string;
        amount: number;
        currency: string;
    }>;
    fetchPayment(id: string): Promise<GatewayPayment>;
    fetchOrderPayments(id: string): Promise<{
        items: GatewayPayment[];
    }>;
    private required;
    private request;
}
