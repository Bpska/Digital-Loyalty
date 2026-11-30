import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { createHmac, timingSafeEqual } from "node:crypto";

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

@Injectable()
export class SoftwareGatewayService {
  constructor(private readonly config: ConfigService) {}
  configured() {
    return Boolean(
      this.config.get("RAZORPAY_KEY_ID") &&
      this.config.get("RAZORPAY_KEY_SECRET"),
    );
  }
  keyId(): string {
    return this.required("RAZORPAY_KEY_ID");
  }
  verifyCheckout(orderId: string, paymentId: string, signature: string) {
    return this.verify(
      `${orderId}|${paymentId}`,
      signature,
      this.required("RAZORPAY_KEY_SECRET"),
    );
  }
  verifyWebhook(raw: Buffer, signature: string) {
    return this.verify(
      raw,
      signature,
      this.required("RAZORPAY_WEBHOOK_SECRET"),
    );
  }
  private verify(value: string | Buffer, signature: string, secret: string) {
    const expected = createHmac("sha256", secret).update(value).digest("hex");
    return (
      /^[a-f0-9]{64}$/i.test(signature) &&
      timingSafeEqual(
        Buffer.from(expected, "hex"),
        Buffer.from(signature, "hex"),
      )
    );
  }
  async createOrder(id: string, amount: number, businessId: string) {
    return this.request("/orders", {
      amount,
      currency: "INR",
      receipt: id,
      notes: { businessId, purpose: "heylane_software" },
    }) as Promise<{ id: string; amount: number; currency: string }>;
  }
  fetchPayment(id: string) {
    return this.request(
      `/payments/${encodeURIComponent(id)}`,
    ) as Promise<GatewayPayment>;
  }
  async fetchOrderPayments(id: string) {
    return this.request(
      `/orders/${encodeURIComponent(id)}/payments`,
    ) as Promise<{ items: GatewayPayment[] }>;
  }
  private required(key: string): string {
    const value = this.config.get<string>(key);
    if (!value)
      throw new ServiceUnavailableException(
        "Software payment gateway is not configured. Contact HeyLane support.",
      );
    return value;
  }
  private async request(path: string, body?: unknown): Promise<unknown> {
    const auth = Buffer.from(
      `${this.keyId()}:${this.required("RAZORPAY_KEY_SECRET")}`,
    ).toString("base64");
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
      if (!response.ok) throw new Error("Gateway request failed");
      return await response.json();
    } catch {
      throw new BadGatewayException(
        "Unable to contact Razorpay. Please retry.",
      );
    }
  }
}
