const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PERSON_NAME_ALLOWED_REGEX = /^[\p{L}\s.'-]+$/u;

export function sanitizePersonNameInput(value, maxLength = 80) {
  return String(value ?? '')
    .replace(/[0-9]/g, '')
    .replace(/[^\p{L}\s.'-]/gu, '')
    .replace(/\s{2,}/g, ' ')
    .slice(0, maxLength);
}

export function validatePersonName(
  value,
  label = 'Full name',
  { required = true, min = 2, max = 80 } = {},
) {
  const raw = String(value ?? '');
  const trimmed = raw.trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (/\d/.test(trimmed)) return `${label} cannot contain numbers.`;
  if (!PERSON_NAME_ALLOWED_REGEX.test(trimmed)) {
    return `${label} can only contain letters, spaces, dots, hyphens, or apostrophes.`;
  }
  const lettersCount = (trimmed.match(/\p{L}/gu) || []).length;
  if (lettersCount < min) return `${label} must have at least ${min} letters.`;
  if (trimmed.length > max) return `${label} must be at most ${max} characters.`;
  return '';
}

export function sanitizeBasicPhoneInput(value, maxDigits = 11) {
  const raw = String(value ?? '').trim();
  const digitsOnly = raw.replace(/\D/g, '');
  if (raw.startsWith('+') && digitsOnly.startsWith('91') && digitsOnly.length === 12) {
    return digitsOnly.slice(2, 2 + maxDigits);
  }
  return digitsOnly.slice(0, maxDigits);
}

export function validateBasicPhone(
  value,
  label = 'Phone number',
  { required = true, minDigits = 10, maxDigits = 11, allowCountryPrefix = false } = {},
) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (/[a-zA-Z]/.test(trimmed)) return `${label} can only contain digits.`;
  if (allowCountryPrefix && /^\+91[\s-]?\d{10}$/.test(trimmed)) {
    const localDigits = trimmed.replace(/\D/g, '').slice(-10);
    if (/^0+$/.test(localDigits)) return `Enter a valid ${label.toLowerCase()}.`;
    return '';
  }
  const digits = trimmed.replace(/\D/g, '');
  if (digits.length < minDigits || digits.length > maxDigits) {
    return `${label} must be ${minDigits} to ${maxDigits} digits.`;
  }
  if (/^0+$/.test(digits)) return `Enter a valid ${label.toLowerCase()}.`;
  return '';
}

export function validateEmail(value, label = 'Email address', { required = false, max = 254 } = {}) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (trimmed.length > max || !EMAIL_REGEX.test(trimmed)) {
    return `Enter a valid ${label.toLowerCase()}.`;
  }
  return '';
}

export function validateGstin(value, { required = false } = {}) {
  const clean = String(value ?? '').trim().toUpperCase();
  if (!clean) return required ? 'GSTIN is required.' : '';
  if (!GSTIN_REGEX.test(clean)) {
    return 'Enter a valid 15-character GSTIN (e.g. 21ABCDE1234F1Z5).';
  }
  return '';
}

export function validateNumberField(
  value,
  label = 'Value',
  { required = true, min = 0, max = 10000000, integer = false } = {},
) {
  const raw = String(value ?? '').trim();
  if (!raw) return required ? `${label} is required.` : '';
  const num = Number(raw);
  if (!Number.isFinite(num)) return `${label} must be a valid number.`;
  if (integer && !Number.isInteger(num)) return `${label} must be a whole number.`;
  if (num < min) return `${label} must be at least ${min}.`;
  if (num > max) return `${label} cannot exceed ${max}.`;
  return '';
}

export function validateTextLength(
  value,
  label = 'Field',
  { required = false, min = 0, max = 500 } = {},
) {
  const trimmed = String(value ?? '').trim();
  if (!trimmed) return required ? `${label} is required.` : '';
  if (min > 0 && trimmed.length < min) return `${label} must be at least ${min} characters.`;
  if (trimmed.length > max) return `${label} must be at most ${max} characters.`;
  return '';
}
