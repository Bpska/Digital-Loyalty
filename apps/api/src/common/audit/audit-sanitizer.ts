import { Prisma } from '@prisma/client';

const SENSITIVE_KEY_PATTERN =
  /^(password|password_hash|passwordhash|currentpassword|newpassword|oldpassword|otp|code|verificationcode|verification_code|token|accesstoken|access_token|refreshtoken|refresh_token|tokenhash|token_hash|previoustokenhash|secret|apikey|api_key|privatekey|private_key|authorization|cookie|set-cookie|pin|cvv|cardnumber|fcmtoken|fcm_token|razorpay.?signature)$/i;

const PII_KEY_PATTERN =
  /^(email|phone|mobile|guestemail|guest_email|guestphone|guest_phone|emergencycontact|emergency_contact|emergencyphone|emergency_phone|arrivedfrom|arrived_from|goingto|going_to|vehiclenumber|vehicle_number|signaturedata|signature_data|maskedidnumber|masked_id_number|photofronturl|photo_front_url|photobackurl|photo_back_url|ipaddress|ip_address)$/i;

const DATA_URI_OR_BASE64_DOC = /^data:[a-z0-9.+-]+\/[a-z0-9.+-]+;base64,/i;

export function sanitizeAuditValue(value: unknown, depth = 0): unknown {
  if (value === null || value === undefined) return value;
  if (depth > 6) return '[TRUNCATED_DEPTH]';

  if (typeof value === 'string') {
    if (DATA_URI_OR_BASE64_DOC.test(value)) {
      return '[MEDIA_OR_DOCUMENT_OMITTED]';
    }
    if (value.length > 2048) {
      return `${value.slice(0, 256)}...[TRUNCATED_${value.length}_CHARS]`;
    }
    return value;
  }

  if (typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Prisma.Decimal.isDecimal(value)) {
    return value.toString();
  }

  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return '[BINARY_OMITTED]';
  }

  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => sanitizeAuditValue(item, depth + 1));
  }

  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (v === undefined) continue;
      if (SENSITIVE_KEY_PATTERN.test(k) || PII_KEY_PATTERN.test(k) || /password|secret|token|otp|verification|document|kyc|passport|aadhaar|aadhar|base64|content|raw.?body|private.?key|api.?key|qr.?payload|fcm.?token|signature.?data/i.test(k)) {
        out[k] = '[REDACTED]';
      } else if (/^(file|document|rawBody|bannerImage|base64|contentBase64)$/i.test(k) && typeof v === 'string' && v.length > 256) {
        out[k] = '[DOCUMENT_CONTENT_OMITTED]';
      } else {
        out[k] = sanitizeAuditValue(v, depth + 1);
      }
    }
    return out;
  }

  return String(value);
}

const IGNORED_DIFF_KEYS = new Set(['updatedAt', 'updated_at', 'createdAt', 'created_at']);

export function computeChangedFields(
  before: Record<string, unknown> | null | undefined,
  after: Record<string, unknown> | null | undefined,
): string[] {
  if (!before || !after) return [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  const changed: string[] = [];
  for (const key of keys) {
    if (IGNORED_DIFF_KEYS.has(key)) continue;
    const bVal = sanitizeAuditValue(before[key]);
    const aVal = sanitizeAuditValue(after[key]);
    if (JSON.stringify(bVal) !== JSON.stringify(aVal)) {
      changed.push(key);
    }
  }
  return changed.sort();
}
