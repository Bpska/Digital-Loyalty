export interface QuoteSignatureInput {
    id: string;
    expiresAt: Date;
    fingerprint: string;
    total: string;
}
export declare function signHotelQuote(secret: string, input: QuoteSignatureInput): string;
export declare function verifyHotelQuoteSignature(secret: string, input: QuoteSignatureInput, signature: string, now?: Date): boolean;
