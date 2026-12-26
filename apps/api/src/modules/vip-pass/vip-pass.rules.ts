import { createHash, randomInt, timingSafeEqual } from 'node:crypto';

export type VipDiscountType = 'FLAT' | 'PERCENT';

export interface VipDiscountInput {
  billAmount: number;
  discountType: string;
  discountValue: number;
  maxDiscountPerVisit?: number | null | undefined;
  minBillAmount?: number | null | undefined;
}

export interface VipDiscountResult {
  eligible: boolean;
  discountAmount: number;
  netBillAmount: number;
  reason?: string | undefined;
}

export function generateVipPassNumber(now: Date = new Date()): string {
  const yy = String(now.getUTCFullYear()).slice(-2);
  const digits = String(randomInt(100000, 1000000));
  return `HLP-${yy}-${digits}`;
}

export function normalizePassNumber(raw: string): string {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function generateOtpCode(): string {
  return String(randomInt(100000, 1000000));
}

export function hashVipOtp(passId: string, otpCode: string): string {
  return createHash('sha256')
    .update(`heylane-vip-otp:${passId}:${otpCode.trim()}`)
    .digest('hex');
}

export function verifyVipOtpHash(passId: string, otpCode: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashVipOtp(passId, otpCode), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

export function maskPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '****';
  return `${digits.slice(0, 2)}******${digits.slice(-4)}`;
}

export function maskEmail(email?: string | null): string | null {
  if (!email || !email.includes('@')) return null;
  const [local, domain] = email.split('@');
  if (!local || !domain) return null;
  const head = local.slice(0, Math.min(2, local.length));
  return `${head}***@${domain}`;
}

export function computeVipPassDiscount(input: VipDiscountInput): VipDiscountResult {
  const bill = Number.isFinite(input.billAmount) ? Math.max(0, Number(input.billAmount)) : 0;
  const minBill = Math.max(0, Number(input.minBillAmount ?? 0));
  const value = Math.max(0, Number(input.discountValue ?? 0));
  const type = String(input.discountType || 'PERCENT').toUpperCase() === 'FLAT' ? 'FLAT' : 'PERCENT';

  if (bill <= 0) {
    return { eligible: false, discountAmount: 0, netBillAmount: 0, reason: 'Bill amount must be greater than zero' };
  }
  if (minBill > 0 && bill < minBill) {
    return {
      eligible: false,
      discountAmount: 0,
      netBillAmount: Number(bill.toFixed(2)),
      reason: `Minimum bill amount of ₹${minBill.toLocaleString('en-IN')} is required to use this VIP Pass`,
    };
  }

  let rawDiscount = type === 'FLAT' ? value : (bill * value) / 100;
  if (type === 'PERCENT' && input.maxDiscountPerVisit !== null && input.maxDiscountPerVisit !== undefined) {
    const cap = Math.max(0, Number(input.maxDiscountPerVisit));
    if (cap > 0) {
      rawDiscount = Math.min(rawDiscount, cap);
    }
  }
  const discountAmount = Number(Math.min(bill, Math.max(0, rawDiscount)).toFixed(2));
  const netBillAmount = Number(Math.max(0, bill - discountAmount).toFixed(2));
  return { eligible: discountAmount > 0, discountAmount, netBillAmount };
}

export function evaluateVipPassState(
  pass: {
    status: string;
    validUntil: Date;
    visitsUsed: number;
    maxVisits?: number | null | undefined;
  },
  now: Date = new Date(),
): {
  usable: boolean;
  effectiveStatus: 'ACTIVE' | 'EXPIRED' | 'REVOKED' | 'EXHAUSTED';
  remainingVisits: number | null;
  reason?: string | undefined;
} {
  const status = String(pass.status || 'ACTIVE').toUpperCase();
  const maxVisits = pass.maxVisits ?? null;
  const remainingVisits = maxVisits !== null ? Math.max(0, maxVisits - pass.visitsUsed) : null;

  if (status === 'REVOKED') {
    return { usable: false, effectiveStatus: 'REVOKED', remainingVisits, reason: 'This VIP Pass has been revoked by the hotel' };
  }
  if (pass.validUntil.getTime() < now.getTime() || status === 'EXPIRED') {
    return { usable: false, effectiveStatus: 'EXPIRED', remainingVisits, reason: 'This VIP Pass has expired' };
  }
  if (maxVisits !== null && pass.visitsUsed >= maxVisits) {
    return { usable: false, effectiveStatus: 'EXHAUSTED', remainingVisits: 0, reason: 'All allowed VIP Pass visits have been used' };
  }
  return { usable: true, effectiveStatus: 'ACTIVE', remainingVisits };
}
