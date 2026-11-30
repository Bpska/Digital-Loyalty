/**
 * HeyLane Unified Error Code Registry
 * Preserves exact legacy string keys while introducing standardized HL codes and registry metadata.
 */
export declare const ErrorCode: {
    readonly VALIDATION_FAILED: "VALIDATION_FAILED";
    readonly AUTH_INVALID_CREDENTIALS: "AUTH_INVALID_CREDENTIALS";
    readonly AUTH_TOKEN_INVALID: "AUTH_TOKEN_INVALID";
    readonly AUTH_SESSION_REVOKED: "AUTH_SESSION_REVOKED";
    readonly AUTH_REFRESH_REUSE_DETECTED: "AUTH_REFRESH_REUSE_DETECTED";
    readonly AUTH_FORBIDDEN: "AUTH_FORBIDDEN";
    readonly TENANT_MEMBERSHIP_REQUIRED: "TENANT_MEMBERSHIP_REQUIRED";
    readonly RESOURCE_NOT_FOUND: "RESOURCE_NOT_FOUND";
    readonly IDEMPOTENCY_KEY_REQUIRED: "IDEMPOTENCY_KEY_REQUIRED";
    readonly IDEMPOTENCY_KEY_CONFLICT: "IDEMPOTENCY_KEY_CONFLICT";
    readonly IDEMPOTENCY_KEY_IN_PROGRESS: "IDEMPOTENCY_KEY_IN_PROGRESS";
    readonly INTERNAL_ERROR: "INTERNAL_ERROR";
    readonly PRICE_CHANGED: "PRICE_CHANGED";
    readonly SOLD_OUT: "SOLD_OUT";
    readonly INSUFFICIENT_STOCK: "INSUFFICIENT_STOCK";
    readonly INSUFFICIENT_POINTS: "INSUFFICIENT_POINTS";
    readonly RESTRICTION_FAILED: "RESTRICTION_FAILED";
    readonly QUOTE_INVALID: "QUOTE_INVALID";
    readonly PAYMENT_REQUIRED: "PAYMENT_REQUIRED";
    readonly PAYMENT_FAILED: "PAYMENT_FAILED";
    readonly PAYMENT_SIGNATURE_INVALID: "PAYMENT_SIGNATURE_INVALID";
    readonly REFUND_FAILED: "REFUND_FAILED";
    readonly HL_AUTH_001: "HL-AUTH-001";
    readonly HL_AUTH_002: "HL-AUTH-002";
    readonly HL_AUTH_003: "HL-AUTH-003";
    readonly HL_AUTH_004: "HL-AUTH-004";
    readonly HL_AUTH_005: "HL-AUTH-005";
    readonly HL_AUTH_006: "HL-AUTH-006";
    readonly HL_SEC_001: "HL-SEC-001";
    readonly HL_PTS_001: "HL-PTS-001";
    readonly HL_PTS_002: "HL-PTS-002";
    readonly HL_QR_001: "HL-QR-001";
    readonly HL_QR_002: "HL-QR-002";
    readonly HL_QR_003: "HL-QR-003";
    readonly HL_BOOK_001: "HL-BOOK-001";
    readonly HL_PAY_001: "HL-PAY-001";
    readonly HL_SYS_001: "HL-SYS-001";
    readonly HL_SYS_002: "HL-SYS-002";
    readonly HL_SYS_003: "HL-SYS-003";
};
export type ErrorCodeValue = (typeof ErrorCode)[keyof typeof ErrorCode] | string;
export interface LocalizedMessage {
    en: string;
    hi: string;
    or: string;
}
export declare const HL_CODE_MAP: Record<string, string>;
export declare const ERROR_REGISTRY: Record<string, {
    message: LocalizedMessage;
    retryable: boolean;
}>;
