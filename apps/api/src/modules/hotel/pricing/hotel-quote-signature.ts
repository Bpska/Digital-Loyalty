import { createHmac, timingSafeEqual } from 'node:crypto';
export interface QuoteSignatureInput { id:string; expiresAt:Date; fingerprint:string; total:string; }
export function signHotelQuote(secret:string,input:QuoteSignatureInput):string{return createHmac('sha256',secret).update(`${input.id}.${input.expiresAt.toISOString()}.${input.fingerprint}.${input.total}`).digest('hex');}
export function verifyHotelQuoteSignature(secret:string,input:QuoteSignatureInput,signature:string,now=new Date()):boolean{if(input.expiresAt<=now)return false;const expected=signHotelQuote(secret,input);return signature.length===expected.length&&timingSafeEqual(Buffer.from(signature),Buffer.from(expected));}
