"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.signHotelQuote = signHotelQuote;
exports.verifyHotelQuoteSignature = verifyHotelQuoteSignature;
const node_crypto_1 = require("node:crypto");
function signHotelQuote(secret, input) { return (0, node_crypto_1.createHmac)('sha256', secret).update(`${input.id}.${input.expiresAt.toISOString()}.${input.fingerprint}.${input.total}`).digest('hex'); }
function verifyHotelQuoteSignature(secret, input, signature, now = new Date()) { if (input.expiresAt <= now)
    return false; const expected = signHotelQuote(secret, input); return signature.length === expected.length && (0, node_crypto_1.timingSafeEqual)(Buffer.from(signature), Buffer.from(expected)); }
//# sourceMappingURL=hotel-quote-signature.js.map