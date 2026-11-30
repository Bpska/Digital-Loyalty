import { ConfigService } from '@nestjs/config';
import type { Environment } from '../../../config/environment';
export declare class RazorpayClient {
    private readonly config;
    constructor(config: ConfigService<Environment, true>);
    keyId(): string;
    createOrder(input: {
        amountPaise: number;
        receipt: string;
        notes: Record<string, string>;
    }): Promise<{
        id: string;
        amount: number;
        currency: string;
        status: string;
    }>;
    refund(paymentId: string, amountPaise: number, notes: Record<string, string>): Promise<{
        id: string;
        amount: number;
        status: string;
    }>;
    verifyCheckout(orderId: string, paymentId: string, signature: string): boolean;
    verifyWebhook(raw: Buffer, signature: string): boolean;
    private verify;
    private required;
    private post;
}
